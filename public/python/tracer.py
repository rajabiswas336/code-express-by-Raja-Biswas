"""Code Express engine.

Runs a child's program for real, watches it line by line, and records one "stop" per line:
what happened in plain words, what is in every box (variable), what was printed, what was drawn.
The page then plays the recorded stops back like a train ride, forwards or backwards.
"""
import ast
import copy
import difflib
import json
import operator
import random
import re
import sys
import time
import types

FILE = "<ride>"
MAX_STEPS = 3000
MAX_SECONDS = 8
MAX_OUTPUT = 20000
MAX_DEPTH = 120


class NeedInput(BaseException):
    """input() was called and the child has not answered yet."""

    def __init__(self, prompt):
        self.prompt = prompt


class TooLong(BaseException):
    """The program passed the step or time limit, most likely a loop with no way out."""


# ---------------------------------------------------------------- showing values

def show(value, limit=60):
    """A value the way a child would type it, kept short."""
    if isinstance(value, str):
        text = '"' + value.replace("\n", "\\n") + '"' if '"' not in value else repr(value)
    elif type(value).__name__ == "Turtle":
        text = "a turtle"
    else:
        try:
            text = repr(value)
        except Exception:
            text = "a " + type(value).__name__
        if " object at 0x" in text:
            text = "a " + type(value).__name__
    return text if len(text) <= limit else text[: limit - 1] + "…"


def pack(value, depth=0):
    """A value as plain data for the page to draw."""
    if value is None:
        return {"t": "none"}
    if isinstance(value, bool):
        return {"t": "bool", "v": value}
    if isinstance(value, (int, float)):
        return {"t": "num", "v": show(value, 24)}
    if isinstance(value, str):
        return {"t": "str", "v": value if len(value) <= 80 else value[:79] + "…"}
    kind = type(value).__name__
    if kind == "Turtle":
        return {"t": "turtle"}
    if depth >= 3:
        return {"t": "obj", "v": show(value, 24)}
    if isinstance(value, (list, tuple, set, frozenset)):
        items = list(value)
        if isinstance(value, (set, frozenset)):
            items.sort(key=str)
        return {
            "t": "list" if isinstance(value, list) else "tuple" if isinstance(value, tuple) else "set",
            "v": [pack(item, depth + 1) for item in items[:24]],
            "more": max(0, len(items) - 24),
        }
    if isinstance(value, dict):
        items = list(value.items())
        return {
            "t": "dict",
            "v": [[show(k, 20), pack(v, depth + 1)] for k, v in items[:24]],
            "more": max(0, len(items) - 24),
        }
    fields = getattr(value, "__dict__", None)
    if type(value).__module__ == "__main__" and isinstance(fields, dict):
        items = [(k, v) for k, v in fields.items() if not k.startswith("_")]
        return {"t": "thing", "cls": kind, "v": [[k, pack(v, depth + 1)] for k, v in items[:12]], "more": 0}
    return {"t": "obj", "v": show(value, 24)}


HIDDEN_TYPES = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, types.MethodType, type)


def visible(names):
    out = []
    for name, value in names.items():
        if name.startswith("_") or name.startswith(".") or isinstance(value, HIDDEN_TYPES):
            continue
        if type(value).__name__ == "Screen":
            continue
        out.append([name, pack(value)])
    return out


# ---------------------------------------------------------------- the track map

LOOPS = (ast.For, ast.While)
DEFS = (ast.FunctionDef, ast.AsyncFunctionDef)


def call_name(node):
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name):
            return node.func.id
        if isinstance(node.func, ast.Attribute):
            return node.func.attr
    return ""


def has_input(node):
    return any(call_name(n) == "input" for n in ast.walk(node))


class TrackMap:
    """Turns the program into stations, switches and loops, and finds the station for any line."""

    def __init__(self, tree, code):
        self.src = code.split("\n")
        self.at = {}       # line number -> syntax node
        self.lines = []    # functions: each one gets its own little railway line
        self.main = self.block(tree.body)

    def text(self, line):
        text = self.src[line - 1].strip() if line <= len(self.src) else ""
        return re.sub(r"\s*:\s*(#.*)?$", "", text)

    def register(self, node, first, last):
        for line in range(first, last + 1):
            self.at.setdefault(line, node)

    def block(self, body):
        out, seen = [], set()
        for node in body:
            if node.lineno in seen:      # a = 1; b = 2 on one line is one station
                continue
            seen.add(node.lineno)
            out.append(self.station(node))
        return out

    def station(self, node):
        line = node.lineno
        info = {"id": str(line), "line": line, "code": self.text(line), "type": "stmt", "act": self.act(node)}
        inner = getattr(node, "body", None)
        one_line = isinstance(inner, list) and inner and inner[0].lineno == line
        if isinstance(node, DEFS):
            self.register(node, line, line)
            if not one_line:
                self.function(node)
        elif isinstance(node, ast.ClassDef):
            self.register(node, line, line)
            for item in node.body:
                if isinstance(item, DEFS) and item.body[0].lineno != item.lineno:
                    self.register(item, item.lineno, item.lineno)
                    self.function(item, node.name + ".")
        elif one_line or not isinstance(inner, list) and not isinstance(node, ast.Match):
            self.register(node, line, node.end_lineno)
        elif isinstance(node, ast.If):
            self.register(node, line, node.body[0].lineno - 1)
            info["type"] = "split"
            info["cols"] = [
                {"label": "yes", "body": self.block(node.body)},
                {"label": "no", "body": self.block(node.orelse)},
            ]
        elif isinstance(node, LOOPS):
            self.register(node, line, node.body[0].lineno - 1)
            info["type"] = "loop"
            info["labels"] = ["next", "done"] if isinstance(node, ast.For) else ["yes", "no"]
            info["body"] = self.block(node.body)
            info["after"] = self.block(node.orelse)
        elif isinstance(node, ast.Try):
            self.register(node, line, node.body[0].lineno - 1)
            info["type"] = "split"
            info["cols"] = [{"label": "try", "body": self.block(node.body + node.orelse)}]
            for handler in node.handlers:
                info["cols"].append({"label": "oops", "body": [self.heading(handler)] + self.block(handler.body)})
            info["after"] = self.block(node.finalbody)
        elif isinstance(node, ast.Match):
            self.register(node, line, node.cases[0].pattern.lineno - 1)
            info["type"] = "split"
            info["cols"] = []
            for case in node.cases:
                case.lineno = case.pattern.lineno
                info["cols"].append({"label": "", "body": [self.heading(case)] + self.block(case.body)})
        else:                             # with ...:
            self.register(node, line, node.body[0].lineno - 1)
            info["type"] = "group"
            info["body"] = self.block(node.body)
        return info

    def heading(self, node):
        self.register(node, node.lineno, max(node.lineno, node.body[0].lineno - 1))
        return {"id": str(node.lineno), "line": node.lineno, "code": self.text(node.lineno), "type": "stmt", "act": "check"}

    def function(self, node, prefix=""):
        slot = {"id": "F%d" % node.lineno, "line": node.lineno, "name": prefix + node.name}
        self.lines.append(slot)
        slot["code"] = "%s(%s)" % (prefix + node.name, ", ".join(a.arg for a in node.args.args))
        slot["body"] = self.block(node.body)

    @staticmethod
    def act(node):
        if isinstance(node, (ast.Break, ast.Continue, ast.Return, ast.Raise)):
            return type(node).__name__.lower()
        if isinstance(node, (ast.If, ast.While, ast.Match, ast.Try)):
            return "check"
        if isinstance(node, ast.For):
            return "loop"
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            return "import"
        if isinstance(node, DEFS + (ast.ClassDef,)):
            return "def"
        if isinstance(node, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
            return "input" if has_input(node) else "set"
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            name = call_name(node.value)
            if name == "print":
                return "print"
            if name == "input":
                return "input"
            if name in TURTLE_WORDS:
                return "draw"
            return "call"
        return "other"


# ---------------------------------------------------------------- plain-word explanations

TURTLE_WORDS = {
    "forward": "The turtle walks forward {0} steps.", "fd": "The turtle walks forward {0} steps.",
    "backward": "The turtle walks backward {0} steps.", "back": "The turtle walks backward {0} steps.",
    "bk": "The turtle walks backward {0} steps.",
    "left": "The turtle turns left {0} degrees.", "lt": "The turtle turns left {0} degrees.",
    "right": "The turtle turns right {0} degrees.", "rt": "The turtle turns right {0} degrees.",
    "circle": "The turtle walks in a circle.", "dot": "The turtle stamps a dot.",
    "color": "The turtle picks a new colour.", "pencolor": "The turtle picks a new pen colour.",
    "fillcolor": "The turtle picks a colour to fill shapes with.",
    "bgcolor": "The paper changes colour.",
    "pensize": "The pen is now {0} wide.", "width": "The pen is now {0} wide.",
    "penup": "The pen goes up. Moving will not draw now.", "up": "The pen goes up. Moving will not draw now.",
    "pu": "The pen goes up. Moving will not draw now.",
    "pendown": "The pen goes down, ready to draw.", "down": "The pen goes down, ready to draw.",
    "pd": "The pen goes down, ready to draw.",
    "begin_fill": "Start a shape to colour in.", "end_fill": "The shape is finished. Colour it in!",
    "goto": "The turtle goes straight to a new place.", "setpos": "The turtle goes straight to a new place.",
    "setposition": "The turtle goes straight to a new place.",
    "home": "The turtle goes home to the middle.", "write": "The turtle writes on the paper.",
    "speed": "Set how fast the turtle moves.", "shape": "The turtle changes its look.",
    "hideturtle": "The turtle hides.", "ht": "The turtle hides.",
    "showturtle": "The turtle comes back.", "st": "The turtle comes back.",
    "setheading": "The turtle turns to face {0} degrees.", "seth": "The turtle turns to face {0} degrees.",
    "stamp": "The turtle leaves a stamp of itself.", "done": "The drawing is finished.",
    "mainloop": "The drawing is finished.", "exitonclick": "The drawing is finished.",
    "setx": "The turtle slides sideways.", "sety": "The turtle slides up or down.",
}

LIST_WORDS = {
    "append": "Hook {0} onto the end of **{o}**.", "insert": "Squeeze {1} into **{o}** at place {0}.",
    "remove": "Take {0} out of **{o}**.", "pop": "Unhook a wagon from **{o}**.",
    "sort": "Put **{o}** in order.", "reverse": "Turn **{o}** back to front.",
    "clear": "Empty **{o}**.", "extend": "Hook more wagons onto **{o}**.",
}

COMPARE_WORDS = {
    ast.Gt: "bigger than", ast.Lt: "smaller than", ast.Eq: "the same as", ast.NotEq: "different from",
    ast.GtE: "at least", ast.LtE: "at most", ast.In: "inside", ast.NotIn: "missing from",
}

SIMPLE = (int, float, str, bool)


class Fill(ast.NodeTransformer):
    """Swaps names for the values inside them, so `n > 0` can be shown as `3 > 0`."""

    def __init__(self, env):
        self.env = env

    def literal(self, value):
        text = show(value, 40)
        if isinstance(value, (int, float)) and not isinstance(value, bool) and value < 0:
            text = "(%s)" % text
        return ast.Name(id=text, ctx=ast.Load())

    def visit_Name(self, node):
        value = self.env.get(node.id)
        return self.literal(value) if isinstance(value, SIMPLE) else node

    def visit_Constant(self, node):
        return self.literal(node.value) if isinstance(node.value, str) else node

    def visit_Subscript(self, node):
        if isinstance(node.value, ast.Name):
            box, where = self.env.get(node.value.id), node.slice
            key = None
            if isinstance(where, ast.Constant):
                key = where.value
            elif isinstance(where, ast.Name):
                key = self.env.get(where.id)
            if type(box) in (list, tuple, dict, str) and isinstance(key, SIMPLE):
                try:
                    if isinstance(box[key], SIMPLE):
                        return self.literal(box[key])
                except (LookupError, TypeError):
                    pass
        return node

    def visit_Call(self, node):
        node.args = [self.visit(a) for a in node.args]
        return node

    def leave(self, node):
        return node

    visit_Lambda = visit_ListComp = visit_SetComp = visit_DictComp = visit_GeneratorExp = visit_JoinedStr = leave


def fill(expr, env):
    try:
        return ast.unparse(Fill(env).visit(copy.deepcopy(expr)))
    except Exception:
        return ast.unparse(expr)


SUMS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv,
        ast.FloorDiv: operator.floordiv, ast.Mod: operator.mod}
SIGNS = {ast.Gt: ">", ast.Lt: "<", ast.Eq: "==", ast.NotEq: "!=", ast.GtE: ">=", ast.LtE: "<=", ast.In: "in", ast.NotIn: "not in"}
TESTS = {ast.Gt: operator.gt, ast.Lt: operator.lt, ast.Eq: operator.eq, ast.NotEq: operator.ne, ast.GtE: operator.ge,
         ast.LtE: operator.le, ast.In: lambda a, b: a in b, ast.NotIn: lambda a, b: a not in b}
BOXES = (list, tuple, set, dict)


def work_out(node, env):
    """The value of a simple expression. Anything that might run the child's own code again is refused."""
    if isinstance(node, ast.Constant):
        return node.value
    if isinstance(node, ast.Name):
        value = env[node.id]
        if type(value) in SIMPLE or value is None or type(value) in BOXES and all(type(item) in SIMPLE for item in value):
            return value
    if isinstance(node, ast.BinOp):
        left, right = work_out(node.left, env), work_out(node.right, env)
        if type(left) in (int, float) and type(right) in (int, float):
            return SUMS[type(node.op)](left, right)
    if isinstance(node, ast.UnaryOp):
        value = work_out(node.operand, env)
        if isinstance(node.op, ast.Not):
            return not value
        if isinstance(node.op, ast.USub) and type(value) in (int, float):
            return -value
    if isinstance(node, ast.Compare) and len(node.ops) == 1:
        return TESTS[type(node.ops[0])](work_out(node.left, env), work_out(node.comparators[0], env))
    if isinstance(node, ast.Subscript):
        box, key = work_out(node.value, env), work_out(node.slice, env)
        if type(box[key]) in SIMPLE:
            return box[key]
    if isinstance(node, ast.Call) and not node.keywords:
        if isinstance(node.func, ast.Name) and node.func.id == "len" and "len" not in env and len(node.args) == 1:
            return len(work_out(node.args[0], env))
        if isinstance(node.func, ast.Attribute) and node.func.attr in ("lower", "upper", "strip") and not node.args:
            value = work_out(node.func.value, env)
            if type(value) is str:
                return getattr(value, node.func.attr)()
    raise ValueError("too tricky to work out twice")


def compare_part(test, env, yes):
    """One question for the signal to show: what is on each side, where it came from, and is it true?"""
    def side(name, expr):
        try:
            value = show(work_out(expr, env), 40)
        except Exception:
            value = fill(expr, env)
        part[name] = short(value, 14)
        if not isinstance(expr, ast.Constant) and ast.unparse(expr) != value:
            part[name + "from"] = short(ast.unparse(expr), 16)

    part = {"ok": yes}
    if isinstance(test, ast.Compare) and len(test.ops) == 1 and type(test.ops[0]) in SIGNS:
        part["op"], part["words"] = SIGNS[type(test.ops[0])], COMPARE_WORDS[type(test.ops[0])]
        side("l", test.left)
        side("r", test.comparators[0])
        return part
    part["l"] = short(fill(test, env), 30)
    if ast.unparse(test) != part["l"]:
        part["lfrom"] = short(ast.unparse(test), 30)
    return part


def compare_parts(test, env, yes):
    """`a > 1 and b > 2` is two questions. Python skips the second one if the first has settled it."""
    if isinstance(test, ast.BoolOp) and len(test.values) <= 3:
        both, parts, settled = isinstance(test.op, ast.And), [], False
        try:
            for value in test.values:
                ok = None if settled else bool(work_out(value, env))
                parts.append(compare_part(value, env, ok))
                settled = settled or ok is not both
            return {"join": "and" if both else "or", "parts": parts}
        except Exception:
            pass
    return {"parts": [compare_part(test, env, yes)]}


def math_expr(node):
    """The part of a line worth showing as a sum: `n > 0` -> `3 > 0` -> `True`."""
    if isinstance(node, (ast.If, ast.While)):
        return node.test
    if isinstance(node, ast.AugAssign):
        target = copy.deepcopy(node.target)
        target.ctx = ast.Load()
        return ast.BinOp(left=target, op=node.op, right=node.value)
    if isinstance(node, (ast.Assign, ast.AnnAssign, ast.Return)) and node.value is not None:
        if isinstance(node.value, (ast.BinOp, ast.Compare, ast.BoolOp, ast.Subscript, ast.UnaryOp, ast.Name)):
            return node.value
    return None


def short(text, limit=44):
    return text if len(text) <= limit else text[: limit - 1] + "…"


def equation(source, filled, result):
    """The three faces of a sum, without repeats: `a + b`, `4 + 7`, `11`."""
    chain = []
    for part in (source, filled, result):
        if part is not None and (not chain or chain[-1] != short(part)):
            chain.append(short(part))
    return chain if source is not None and len(chain) > 1 else None


class Ride:
    """One run of the program."""

    def __init__(self, tree, code, answers):
        self.map = TrackMap(tree, code)
        self.answers = list(answers)
        self.asked = 0
        self.steps = []
        self.out = []
        self.out_len = 0
        self.stack = []
        self.cur = None
        self.halt = None
        self.rounds = {}
        self.last_line = {}
        self.deadline = time.monotonic() + MAX_SECONDS

    # -------- things the program can touch

    def write(self, text):
        text = str(text)
        kept = text[: max(0, MAX_OUTPUT - self.out_len)]
        self.out.append(kept)
        self.out_len += len(kept)
        return len(text)

    def flush(self):
        pass

    def input(self, prompt=""):
        if self.halt:
            raise self.halt
        prompt = str(prompt)
        if self.asked >= len(self.answers):
            self.halt = NeedInput(prompt)
            raise self.halt
        answer = self.answers[self.asked]
        self.asked += 1
        self.write(prompt + answer + "\n")
        return answer

    # -------- recording stops

    def env(self, frame):
        env = dict(frame.f_globals)
        if frame.f_locals is not frame.f_globals:
            env.update(dict(frame.f_locals))
        return env

    def snapshot(self):
        # Deep tricks only show the main tray and the newest few, or recursion would fill the screen.
        stack = self.stack if len(self.stack) <= 5 else self.stack[:1] + self.stack[-4:]
        return [{"name": name, "vars": visible(dict(frame.f_locals))} for frame, name in stack]

    def begin(self, frame, line, kind="line"):
        node = self.map.at.get(line)
        env = self.env(frame)
        expr = math_expr(node) if node is not None else None
        if expr is not None and has_input(expr):
            expr = None
        args = []
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            args = [fill(a, env) for a in node.value.args]
        self.cur = {
            "k": kind, "n": str(node.lineno) if node is not None else str(line), "l": line,
            "node": node, "frame": frame, "had": env, "out": self.out_len, "asked": self.asked, "args": args,
            "src": ast.unparse(expr) if expr is not None else None,
            "filled": fill(expr, env) if expr is not None else None,
        }

    def finish(self, following=None, say=None, snap=None, **extra):
        cur, self.cur = self.cur, None
        if cur is None:
            return
        step = {"k": cur["k"], "n": cur["n"], "l": cur["l"]}
        step["say"] = say if say is not None else self.explain(cur, step, cur["node"], cur["frame"], following)
        step["frames"] = snap if snap is not None else self.snapshot()
        step["out"] = self.out_len
        step["draw"] = len(DRAW)
        step.update(extra)
        self.steps.append(step)
        if len(self.steps) >= MAX_STEPS or time.monotonic() > self.deadline:
            self.halt = TooLong()
            raise self.halt

    @staticmethod
    def outcome(node, following):
        return following is not None and node.body[0].lineno <= following <= node.body[-1].end_lineno

    def explain(self, cur, step, node, frame, following):
        env = self.env(frame)
        if node is None:
            return "Do this line."
        if isinstance(node, (ast.If, ast.While)) and node.body[0].lineno != node.lineno:
            return self.explain_check(cur, step, node, following, env)
        if isinstance(node, ast.For) and node.body[0].lineno != node.lineno:
            return self.explain_for(cur, step, node, following, env)
        if isinstance(node, ast.Assign):
            return self.explain_assign(cur, step, node, env)
        if isinstance(node, ast.AugAssign) or isinstance(node, ast.AnnAssign) and node.value is not None:
            return self.explain_change(cur, step, node, env)
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            return self.explain_call(cur, node.value, env)
        if isinstance(node, DEFS):
            return "Learn a new trick called **%s**. We only do it when somebody calls its name." % node.name
        if isinstance(node, ast.ClassDef):
            return "Learn how to build a new kind of thing: a **%s**." % node.name
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            name = node.module if isinstance(node, ast.ImportFrom) else node.names[0].name
            return "Open the **%s** toolbox so we can use what is inside." % name
        if isinstance(node, ast.Break):
            return "**break** means jump out of the loop right now!"
        if isinstance(node, ast.Continue):
            return "**continue** means skip the rest and start the next round."
        if isinstance(node, ast.Pass):
            return "**pass** means do nothing here. Roll on!"
        if isinstance(node, ast.Try):
            return "Try the next lines carefully. If something breaks, we have a plan."
        if isinstance(node, ast.ExceptHandler):
            return "Something broke, so here is the plan for fixing it."
        if isinstance(node, ast.match_case):
            return "Does this case fit? " + ("Yes!" if self.outcome(node, following) else "No, try the next one.")
        if isinstance(node, ast.Match):
            return "Look at the value and find the case that fits."
        if isinstance(node, ast.Delete):
            return "Throw this away."
        return "Do this line."

    def explain_check(self, cur, step, node, following, env):
        yes = self.outcome(node, following)
        step["res"] = "yes" if yes else "no"
        test, loop = node.test, isinstance(node, ast.While)
        if loop:
            self.count_round(cur, step, node, yes)
        if isinstance(test, ast.Name) and test.id == "_always_":
            question = "Is **True** true?"
            step["check"] = {"q": question, "parts": [{"ok": True, "l": "True"}]}
            return question + " Always! Round we go, until **break** stops the loop."
        chain = equation(cur["src"], cur["filled"], "True" if yes else "False")
        if chain:
            step["math"] = chain
        question = "Is `%s` true?" % short(cur["filled"] or ast.unparse(test))
        if isinstance(test, ast.Compare) and len(test.ops) == 1 and cur["filled"] is not None:
            left, right = short(fill(test.left, env), 24), short(fill(test.comparators[0], env), 24)
            question = "Is %s %s %s?" % (left, COMPARE_WORDS.get(type(test.ops[0]), "the same thing as"), right)
        step["check"] = {"q": question, **compare_parts(test, env, yes)}
        if loop:
            return question + (" Yes! Go round the loop." if yes else " No. Leave the loop.")
        if yes:
            return question + " Yes! Take the **yes** track."
        return question + (" No. Take the **no** track." if node.orelse else " No. Skip past it.")

    def count_round(self, cur, step, node, yes):
        """Which round of the loop is this? Starts again when the loop is entered from outside."""
        key = (id(cur["frame"]), node.lineno)
        before = cur.get("came_from")
        if before is None or not node.lineno <= before <= node.body[-1].end_lineno:
            self.rounds[key] = 0
        if yes:
            self.rounds[key] = self.rounds.get(key, 0) + 1
        step["round"] = self.rounds.get(key, 0)
        return step["round"]

    def explain_for(self, cur, step, node, following, env):
        yes = self.outcome(node, following)
        step["res"] = "yes" if yes else "no"
        turn = self.count_round(cur, step, node, yes)
        if not yes:
            return "Nothing left to take, so leave the loop." if turn else "There is nothing to take, so skip the loop."
        if isinstance(node.iter, ast.Name) and isinstance(env.get(node.iter.id), (list, tuple, str)):
            step["hl"] = {"v": node.iter.id, "i": turn - 1}
        if isinstance(node.target, ast.Name) and node.target.id in env and node.target.id != "_":
            value = short(show(env[node.target.id]), 30)
            return "Round %d! Take the next one: **%s** is now %s." % (turn, node.target.id, value)
        return "Round %d of the loop!" % turn

    def explain_assign(self, cur, step, node, env):
        target = node.targets[0]
        if isinstance(target, ast.Name) and target.id in env:
            name, value = target.id, env[target.id]
            text = short(show(value), 40)
            if type(value).__name__ == "Turtle":
                return "Say hello to a turtle called **%s**." % name
            if has_input(node.value):
                typed = self.answers[cur["asked"]] if cur["asked"] < len(self.answers) else text
                if isinstance(value, (int, float)):
                    return "You typed %s. Turn it into a number and put it in **%s**." % (typed, name)
                return "You typed %s. Put it in **%s**." % (typed, name)
            chain = equation(cur["src"], cur["filled"], text)
            if chain:
                step["math"] = chain
            if cur["k"] == "back":
                return "The answer came back: %s. Put it in **%s**." % (text, name)
            if isinstance(value, list):
                size = len(value)
                return "Build a train called **%s** with %d wagon%s." % (name, size, "" if size == 1 else "s")
            if chain and short(cur["filled"]) != text and not isinstance(node.value, ast.Name):
                made = "`%s` makes %s." % (short(cur["filled"]), text)
                return "%s %s" % (made, self.moved(cur, name, value) or "Put %s in **%s**." % (text, name))
            if name in cur["had"]:
                return "Put %s in **%s**. %s" % (text, name, self.moved(cur, name, value) or "The old value is gone.")
            return "Make a box called **%s** and put %s in it." % (name, text)
        if isinstance(target, (ast.Tuple, ast.List)) and all(isinstance(t, ast.Name) for t in target.elts):
            parts = ["%s in **%s**" % (short(show(env.get(t.id)), 20), t.id) for t in target.elts]
            return "Put " + ", ".join(parts[:-1]) + " and " + parts[-1] + ", all at once."
        return self.explain_place(target, env)

    @staticmethod
    def moved(cur, name, value):
        """Say it when a number got smaller or bigger, because that is what most loops are about."""
        old = cur["had"].get(name)
        if type(old) not in (int, float) or type(value) not in (int, float) or not (old < value or old > value):
            return None
        return "**%s** goes %s from %s to %s." % (name, "down" if value < old else "up", short(show(old), 20), short(show(value), 20))

    @staticmethod
    def explain_place(target, env):
        if isinstance(target, ast.Subscript):
            where = short(fill(target.slice, env), 20)
            return "Change what is at %s in **%s**." % (where, short(ast.unparse(target.value), 20))
        if isinstance(target, ast.Attribute):
            return "Change **%s** on **%s**." % (target.attr, short(ast.unparse(target.value), 20))
        return "Put a new value away."

    def explain_change(self, cur, step, node, env):
        if not isinstance(node.target, ast.Name) or node.target.id not in env:
            return self.explain_place(node.target, env)
        name = node.target.id
        text = short(show(env[name]), 40)
        chain = equation(cur["src"], cur["filled"], text)
        if chain:
            step["math"] = chain
        if isinstance(node, ast.AnnAssign):
            return "Make a box called **%s** and put %s in it." % (name, text)
        after = self.moved(cur, name, env[name]) or "Now **%s** is %s." % (name, text)
        return "`%s` makes %s. %s" % (short(cur["filled"] or ""), text, after)

    def explain_call(self, cur, call, env):
        name, args = call_name(call), cur["args"]
        if name == "print":
            said = "".join(self.out)[cur["out"]:]
            said = said[:-1] if said.endswith("\n") else said
            if not said.strip():
                return "Leave an empty line on the board."
            if said.count("\n") > 1:
                return "Put %d lines on the board." % (said.count("\n") + 1)
            return "Put this on the board: **%s**" % short(said.replace("*", "∗"), 60)
        if name == "input":
            return "You answered! Roll on."
        if name == "sleep":
            return "Take a little rest."
        owner = call.func.value if isinstance(call.func, ast.Attribute) else None
        thing = env.get(owner.id) if isinstance(owner, ast.Name) else None
        words = None
        if name in TURTLE_WORDS and (owner is None or isinstance(thing, types.ModuleType)
                                     or type(thing).__name__ in ("Turtle", "Screen")):
            words = TURTLE_WORDS[name]
        elif name in LIST_WORDS and isinstance(thing, list):
            words = LIST_WORDS[name]
        if words:
            try:
                return words.format(*[short(a, 24) for a in args], o=owner.id if isinstance(owner, ast.Name) else "")
            except IndexError:
                return "The turtle follows its order."
        if cur["k"] == "back":
            return "The **%s** trick is done. Carry on from here." % name
        return "Do **%s**." % name

    # -------- watching the program

    def trace(self, frame, event, arg):
        code = frame.f_code
        if code.co_filename != FILE:
            return None
        is_main = code.co_name == "<module>"
        if not is_main and (code.co_name.startswith("<") or code.co_name.startswith("__annot") or not code.co_flags & 1):
            return None                   # lambdas, generator expressions and class bodies stay hidden
        if self.halt:
            raise self.halt
        if event == "call":
            self.on_call(frame, code, is_main)
        elif event == "line":
            self.on_line(frame)
        elif event == "exception":
            self.on_exception(frame, arg[0])
        elif event == "return":
            self.on_return(frame, arg)
        return self.trace

    def on_call(self, frame, code, is_main):
        if is_main:
            self.stack.append((frame, ""))
            return
        if self.cur is not None:
            self.finish(say="Time for the **%s** trick. Off we go!" % code.co_name)
        if len(self.stack) > MAX_DEPTH:
            raise RecursionError("maximum recursion depth exceeded")
        self.stack.append((frame, code.co_name))
        first = code.co_firstlineno
        inside = frame.f_locals
        names = [n for n in code.co_varnames[: code.co_argcount] if n in inside and n != "self"]
        parts = ["**%s** = %s" % (n, short(show(inside[n]), 20)) for n in names]
        say = "Start **%s**" % code.co_name + (" with " + " and ".join(parts) if parts else "") + "."
        self.cur = {"k": "call", "n": "F%d" % first, "l": first, "node": self.map.at.get(first), "frame": frame, "say": say}

    def settle(self, following):
        """Finish the stop we are at, now that we know which line comes next."""
        cur = self.cur
        if cur is None:
            return
        if "exc" in cur:
            self.finish(say="Oh no, a **%s**! Is there a plan for that?" % cur["exc"], snap=cur["snap"], k="oops")
        else:
            self.finish(following, say=cur.get("say"))

    def on_line(self, frame):
        line, cur = frame.f_lineno, self.cur
        node = self.map.at.get(line)
        # One statement written over several lines is still one stop.
        if cur is not None and node is not None and cur["node"] is node and cur["frame"] is frame \
                and "exc" not in cur and "say" not in cur and not isinstance(node, LOOPS) \
                and (line != cur["l"] or cur.get("wide")):
            cur["wide"] = True
            return
        self.settle(line)
        self.begin(frame, line)
        self.cur["came_from"] = self.last_line.get(id(frame))
        self.last_line[id(frame)] = line

    def on_exception(self, frame, kind):
        if issubclass(kind, (StopIteration, GeneratorExit)):
            return
        if self.cur is None:
            self.begin(frame, frame.f_lineno)
        if "exc" not in self.cur:
            self.cur["exc"] = kind.__name__
            self.cur["snap"] = self.snapshot()

    def on_return(self, frame, value):
        cur = self.cur
        if cur is not None and "exc" in cur:
            self.stack.pop()              # an error is travelling up: keep the stop where it happened
            return
        if cur is not None and isinstance(cur["node"], ast.Return) and "say" not in cur:
            if cur["node"].value is None:
                self.finish(say="**return** means the trick is finished. Go back!")
            else:
                text = short(show(value), 40)
                chain = equation(cur["src"], cur["filled"], text)
                self.finish(say="The trick is done. Send back %s." % text, **({"math": chain} if chain else {}))
        else:
            self.settle(None)
        self.last_line.pop(id(frame), None)
        self.stack.pop()
        if self.stack:
            caller = self.stack[-1][0]
            self.begin(caller, caller.f_lineno, "back")
            self.cur["came_from"] = self.last_line.get(id(caller))


# ---------------------------------------------------------------- friendly errors

KNOWN = ["print", "input", "range", "len", "int", "str", "True", "False", "sum", "max", "min", "import"]


def closest(name, names):
    found = difflib.get_close_matches(name, [n for n in names if not n.startswith("_")], 1, 0.6)
    return found[0] if found else None


def friendly_syntax(err):
    msg, line = err.msg or "", err.lineno or 1
    text = (err.text or "").strip()
    say, hint = "I can't read this line yet.", "Look for a missing bracket, quote mark or comma."
    if "expected ':'" in msg:
        say, hint = "This line needs a colon.", "Lines that start with **if**, **for**, **while**, **def** or **else** end with `:`"
    elif "unterminated" in msg:
        say, hint = "Some words are missing a quote mark.", 'Words need a quote mark at both ends, like `"hello"`.'
    elif "was never closed" in msg:
        say, hint = "A bracket was opened but never closed.", "Every `(` needs a `)` and every `[` needs a `]`."
    elif "unmatched" in msg or "does not match opening" in msg:
        say, hint = "There is a bracket too many, or the wrong kind.", "Count the brackets: they come in pairs."
    elif "expected an indented block" in msg:
        say, hint = "The line inside needs to move to the right.", "Press **Tab** at the start of the line, so it sits inside the one above."
    elif "unexpected indent" in msg:
        say, hint = "This line is too far to the right.", "Take away the spaces at the start of the line."
    elif "unindent does not match" in msg or "inconsistent" in msg:
        say, hint = "The lines don't line up.", "Lines that belong together start at the same place."
    elif "Missing parentheses" in msg:
        say, hint = "**print** needs brackets.", 'Write it like `print("hello")`.'
    elif "cannot assign to" in msg:
        say, hint = "The box name goes on the left.", "Write it like `score = 5`, with the name first."
    elif "Maybe you meant '=='" in msg:
        say, hint = "To check if two things are the same, use two equals signs.", "`=` puts something in a box. `==` asks if they are the same."
    elif "outside function" in msg or "outside loop" in msg or "not properly in loop" in msg:
        say, hint = "This word is in the wrong place.", "**break** goes inside a loop, and **return** goes inside a **def**."
    elif text.startswith(("else", "elif")):
        say, hint = "This **else** has no **if** to belong to.", "Line it up under its **if**."
    elif "Did you mean" in msg:
        word = re.search(r"Did you mean '(.+?)'", msg)
        say, hint = "One word looks a bit wrong.", "Did you mean **%s**?" % word.group(1) if word else "Check the spelling."
    elif "forgot a comma" in msg:
        say, hint = "I think a comma is missing.", "Put a `,` between the things in your list or brackets."
    elif "invalid character" in msg:
        say, hint = "There is a strange character here.", "Delete it and type it again. Copied quote marks are often the wrong kind."
    elif re.match(r"^\d+\w*\s*=", text) or "invalid decimal literal" in msg:
        say, hint = "Names can't start with a number.", "Try the number at the end, like `player1`."
    return {"line": line, "say": say, "hint": hint, "python": "%s: %s" % (type(err).__name__, msg)}


def friendly_error(err, line, names):
    kind, msg = type(err).__name__, str(err)
    say, hint = "Something on this line didn't work.", "Read the line slowly. What did you want it to do?"
    if isinstance(err, UnboundLocalError):
        say = "**%s** is still empty inside this trick." % (getattr(err, "name", None) or "This box")
        hint = "Fill it first, or pass it in through the brackets."
    elif isinstance(err, NameError):
        name = getattr(err, "name", None) or "that"
        near = closest(name, list(names) + KNOWN)
        say = "I can't find anything called **%s**." % name
        if near:
            hint = "Did you mean **%s**? Big and small letters matter." % near
        else:
            hint = 'If it is a box, fill it first: `%s = 5`. If it is a word, it needs quote marks: `"%s"`.' % (name, name)
    elif isinstance(err, ZeroDivisionError):
        say, hint = "You can't share things between zero friends.", "Dividing by 0 is impossible. Check the number after `/`."
    elif isinstance(err, TypeError):
        if "concatenate" in msg or "unsupported operand" in msg:
            say = "Words and numbers can't be added together."
            hint = 'Use a comma in print, like `print("Score", score)`, or turn the number into words with `str(score)`.'
        elif "positional argument" in msg or "missing" in msg:
            say, hint = "This trick got the wrong number of things.", "Count what is inside the brackets."
        elif "not supported between" in msg:
            say, hint = "Words and numbers can't be compared.", "Turn words into a number first with `int(...)`."
        elif "not callable" in msg:
            say, hint = "This isn't a trick, so it can't have brackets after it.", "Did you use the same name for a box and a trick?"
        elif "not subscriptable" in msg or "not iterable" in msg:
            say, hint = "This isn't a list, so I can't look inside it.", "Lists look like `[1, 2, 3]`."
        else:
            say, hint = "These two things don't fit together.", "Check if you are mixing words and numbers."
    elif isinstance(err, KeyError):
        say, hint = "I can't find the label %s." % msg, "Check the spelling of the labels."
    elif isinstance(err, IndexError):
        say, hint = "There is no wagon with that number.", "Counting starts at 0, so a list with 3 wagons has 0, 1 and 2."
    elif isinstance(err, ValueError) and "invalid literal" in msg:
        word = re.search(r": (.+)$", msg)
        say, hint = "I can't turn %s into a number." % (word.group(1) if word else "that"), "Type only digits, like `7`."
    elif isinstance(err, ImportError):
        say = "I don't have the **%s** toolbox on this train." % (err.name or "that")
        hint = "Try **turtle**, **random** or **math**."
    elif isinstance(err, AttributeError):
        name = getattr(err, "name", None) or "that"
        near = closest(name, dir(err.obj)) if getattr(err, "obj", None) is not None else None
        say = "I don't know how to do **%s** here." % name
        hint = "Did you mean **%s**?" % near if near else "Check the spelling after the dot."
    elif isinstance(err, RecursionError):
        say, hint = "This trick keeps calling itself and never stops.", "Give it an **if** that tells it when to stop."
    elif kind == "TurtleError":
        say, hint = msg, err.hint
    return {"line": line, "say": say, "hint": hint, "python": "%s: %s" % (kind, msg.replace("**", ""))}


# ---------------------------------------------------------------- entry points

DRAW = []
TURTLE_SOURCE = ""


class KidSafe(ast.NodeTransformer):
    """Two tiny changes so that every ride can be watched and stopped."""

    def visit_While(self, node):
        self.generic_visit(node)
        # Python skips over `while True` lines when it runs; a name keeps the station on the map.
        if isinstance(node.test, ast.Constant) and node.test.value:
            node.test = ast.copy_location(ast.Name(id="_always_", ctx=ast.Load()), node.test)
        return node

    def visit_ExceptHandler(self, node):
        self.generic_visit(node)
        # A bare `except:` would swallow the signal that stops an endless loop.
        if node.type is None:
            node.type = ast.copy_location(ast.Name(id="Exception", ctx=ast.Load()), node)
        return node


def parse(code):
    try:
        tree = ast.parse(code, FILE)
        compile(tree, FILE, "exec")      # catches `break` outside a loop and friends
        return tree, None
    except SyntaxError as err:
        return None, friendly_syntax(err)
    except (ValueError, RecursionError, MemoryError) as err:
        return None, friendly_syntax(SyntaxError(str(err)))


def check(code):
    """Only read the program: the map if it makes sense, a friendly error if not."""
    tree, problem = parse(code)
    if problem:
        return json.dumps({"error": problem})
    track = TrackMap(tree, code)
    return json.dumps({"map": {"main": track.main, "lines": track.lines}})


def fresh_turtle():
    module = types.ModuleType("turtle")
    module.__dict__["_draw"] = DRAW
    exec(compile(TURTLE_SOURCE, "<turtle>", "exec"), module.__dict__)
    return module


def ride(code, answers_json="[]", seed=1):
    """Run the program and return every stop as JSON."""
    DRAW.clear()
    tree, problem = parse(code)
    if problem:
        return json.dumps({"status": "unreadable", "error": problem})

    tree = ast.fix_missing_locations(KidSafe().visit(tree))
    run = Ride(tree, code, json.loads(answers_json))
    result = {"map": {"main": run.map.main, "lines": run.map.lines}, "status": "ok"}

    random.seed(seed)                    # same seed, same ride: lets us replay after each answer
    sys.modules["turtle"] = fresh_turtle()
    sys.modules["js"] = sys.modules["pyodide_js"] = None
    main = types.ModuleType("__main__")
    main.__dict__.update({"input": run.input, "_always_": True})
    kept = sys.modules["__main__"], sys.stdout, sys.stderr, time.sleep
    sys.modules["__main__"], sys.stdout, sys.stderr, time.sleep = main, run, run, lambda seconds=0: None
    error = None
    try:
        program = compile(tree, FILE, "exec")
        sys.settrace(run.trace)
        exec(program, main.__dict__)
    except NeedInput as stop:
        result["status"], result["prompt"] = "input", stop.prompt
    except TooLong:
        result["status"] = "long"
    except SystemExit:
        pass
    except Exception as err:
        error = err
    finally:
        sys.settrace(None)
        sys.modules["__main__"], sys.stdout, sys.stderr, time.sleep = kept

    last = run.steps[-1] if run.steps else {"n": "start", "l": 0, "frames": []}
    stop = run.cur or last
    end = {"n": stop["n"], "l": stop["l"], "frames": last["frames"], "out": run.out_len, "draw": len(DRAW)}
    if result["status"] == "input":
        end.update(k="ask", say=result["prompt"].strip() or "Type something for the program!")
    elif result["status"] == "long":
        end.update(k="long", say="Phew, that was %d stops and we are still going! Is there a loop with no way out?" % len(run.steps))
    elif error is not None:
        frames = stop.get("snap") or end["frames"]
        names = set(main.__dict__).union(v[0] for f in frames for v in f["vars"])
        result["status"] = "error"
        result["error"] = friendly_error(error, stop["l"], names)
        end.update(k="error", say=result["error"]["say"], frames=frames)
    else:
        end.update(k="end", n="end", l=0, say="End of the line! Your program is finished.")
    run.steps.append(end)
    result.update(steps=run.steps, out="".join(run.out), ops=DRAW)
    return json.dumps(result)
