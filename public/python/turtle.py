"""A small turtle for the browser. Same commands as Python's own turtle, but it writes down what it
draws in `_draw` so the page can replay it. `_draw` is put here by tracer.py."""
import difflib as _difflib
import math as _math
import re as _re

_COLOURS = set("""aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue
blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan
darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen
darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkturquoise
darkviolet deeppink deepskyblue dimgray dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro
ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki
lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow
lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue
mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise
mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab
orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru
pink plum powderblue purple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell
sienna silver skyblue slateblue slategray snow springgreen steelblue tan teal thistle tomato turquoise
violet wheat white whitesmoke yellow yellowgreen""".split())

_MAX_OPS = 60000
_mode = 1.0
_everyone = []


class TurtleError(Exception):
    def __init__(self, message, hint):
        super().__init__(message)
        self.hint = hint


def _colour(args):
    if len(args) == 1 and isinstance(args[0], (tuple, list)):
        args = tuple(args[0])
    if len(args) == 3 and all(isinstance(a, (int, float)) for a in args):
        scale = 255 if _mode == 1.0 and all(a <= 1 for a in args) else 1
        return "rgb(%d,%d,%d)" % tuple(max(0, min(255, round(a * scale))) for a in args)
    name = str(args[0]).lower().replace(" ", "")
    if _re.fullmatch(r"#([0-9a-f]{3}|[0-9a-f]{6})", name):
        return name
    plain = _re.sub(r"\d+$", "", name)
    if plain in _COLOURS:
        return plain
    near = _difflib.get_close_matches(plain, _COLOURS, 1, 0.6)
    raise TurtleError("The turtle doesn't have a colour called **%s**." % args[0],
                      "Did you mean **%s**?" % near[0] if near else "Try **red**, **blue** or **gold**.")


def _add(*op):
    if len(_draw) < _MAX_OPS:
        _draw.append(list(op))


def _r(number):
    return round(number, 2)


class Turtle:
    def __init__(self, shape="turtle", visible=True):
        self._id = len(_everyone)
        _everyone.append(self)
        self._x = self._y = self._h = 0.0
        self._down, self._pen, self._fillc, self._size = True, "black", "black", 2
        self._shape, self._seen, self._path, self._fill_at = "turtle", visible, None, 0
        _add("N", self._id)

    # moving
    def _to(self, x, y):
        old = (_r(self._x), _r(self._y))
        self._x, self._y = float(x), float(y)
        if self._down:
            _add("L", self._id, *old, _r(x), _r(y), self._pen, self._size)
        else:
            _add("M", self._id, *old, _r(x), _r(y))
        if self._path is not None:
            self._path.append([_r(x), _r(y)])

    def forward(self, distance):
        angle = _math.radians(self._h)
        self._to(self._x + _math.cos(angle) * distance, self._y + _math.sin(angle) * distance)

    def backward(self, distance):
        self.forward(-distance)

    def _turn(self, angle):
        old, self._h = self._h, self._h + angle
        _add("R", self._id, _r(old), _r(self._h))
        self._h %= 360

    def left(self, angle):
        self._turn(angle)

    def right(self, angle):
        self._turn(-angle)

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._to(x, y)

    def setx(self, x):
        self._to(x, self._y)

    def sety(self, y):
        self._to(self._x, y)

    def setheading(self, angle):
        self._turn((angle - self._h + 180) % 360 - 180)

    def home(self):
        self._to(0, 0)
        self.setheading(0)

    def circle(self, radius, extent=360, steps=None):
        count = steps or max(6, min(72, int(abs(extent) / 8) + 1))
        turn = extent / count
        length = 2 * radius * _math.sin(_math.radians(turn / 2))
        if radius < 0:
            turn, length = -turn, -length
        self._h += turn / 2
        for _ in range(count):
            angle = _math.radians(self._h)
            _add("R", self._id, _r(self._h), _r(self._h))
            self._to(self._x + _math.cos(angle) * length, self._y + _math.sin(angle) * length)
            self._h += turn
        self._h = (self._h - turn / 2) % 360
        _add("R", self._id, _r(self._h), _r(self._h))

    # pen
    def penup(self):
        self._down = False

    def pendown(self):
        self._down = True

    def isdown(self):
        return self._down

    def pensize(self, width=None):
        if width is None:
            return self._size
        self._size = width

    def _dress(self):
        _add("P", self._id, self._pen, self._fillc)

    def pencolor(self, *args):
        if not args:
            return self._pen
        self._pen = _colour(args)
        self._dress()

    def fillcolor(self, *args):
        if not args:
            return self._fillc
        self._fillc = _colour(args)
        self._dress()

    def color(self, *args):
        if not args:
            return self._pen, self._fillc
        if len(args) == 2:
            self._pen, self._fillc = _colour(args[:1]), _colour(args[1:])
        else:
            self._pen = self._fillc = _colour(args)
        self._dress()

    def begin_fill(self):
        self._path, self._fill_at = [[_r(self._x), _r(self._y)]], len(_draw)

    def end_fill(self):
        if self._path is not None and len(self._path) > 2:
            _add("F", self._id, self._path, self._fillc, self._fill_at)
        self._path = None

    def filling(self):
        return self._path is not None

    def dot(self, size=None, *color):
        if size is None:
            size = max(self._size + 4, self._size * 2)
        _add("D", self._id, _r(self._x), _r(self._y), size, _colour(color) if color else self._pen)

    def write(self, arg, move=False, align="left", font=("Arial", 14, "normal")):
        size = font[1] if len(font) > 1 else 14
        _add("T", self._id, _r(self._x), _r(self._y), str(arg), self._pen, size, align)

    def stamp(self):
        _add("S", self._id, _r(self._x), _r(self._y), _r(self._h), self._fillc)

    def clear(self):
        _add("C", self._id)

    def reset(self):
        self.clear()
        self._down = False
        self._to(0, 0)
        self.setheading(0)
        self._down, self._pen, self._fillc, self._size = True, "black", "black", 2
        self._dress()

    # looks
    def hideturtle(self):
        self._seen = False
        _add("V", self._id, 0)

    def showturtle(self):
        self._seen = True
        _add("V", self._id, 1)

    def isvisible(self):
        return self._seen

    def shape(self, name=None):
        if name is None:
            return self._shape
        self._shape = name

    def speed(self, speed=None):
        return 0 if speed is None else None

    def shapesize(self, *args, **kwargs):
        pass

    # asking
    def position(self):
        return (_r(self._x), _r(self._y))

    def xcor(self):
        return _r(self._x)

    def ycor(self):
        return _r(self._y)

    def heading(self):
        return _r(self._h % 360)

    @staticmethod
    def _point(x, y):
        if isinstance(x, Turtle):
            return x._x, x._y
        return x if y is None else (x, y)

    def distance(self, x, y=None):
        px, py = self._point(x, y)
        return _r(_math.hypot(px - self._x, py - self._y))

    def towards(self, x, y=None):
        px, py = self._point(x, y)
        return _r(_math.degrees(_math.atan2(py - self._y, px - self._x)) % 360)

    def getscreen(self):
        return Screen()

    fd, bk, back, lt, rt = forward, backward, backward, left, right
    setpos = setposition = goto
    seth, pu, up, pd, down, width = setheading, penup, penup, pendown, pendown, pensize
    ht, st, pos, turtlesize = hideturtle, showturtle, position, shapesize


def bgcolor(*args):
    _add("B", _colour(args))


def colormode(mode=None):
    global _mode
    if mode is None:
        return _mode
    _mode = mode


def _ignore(*args, **kwargs):
    return None


class Screen:
    """The window. There is no real window here, so most of its commands quietly do nothing."""

    def bgcolor(self, *args):
        bgcolor(*args)

    def colormode(self, mode=None):
        return colormode(mode)

    def window_width(self):
        return 400

    def window_height(self):
        return 400

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        return _ignore


Pen = RawTurtle = Turtle
done = mainloop = exitonclick = bye = title = setup = tracer = update = screensize = delay = listen = _ignore
_first = None


def _shared(name):
    def run(*args, **kwargs):
        global _first
        if _first is None:
            _first = Turtle()
        return getattr(_first, name)(*args, **kwargs)
    run.__name__ = name
    return run


for _name in [n for n in vars(Turtle) if not n.startswith("_") and n != "getscreen"]:
    globals()[_name] = _shared(_name)

__all__ = [n for n in list(globals()) if not n.startswith("_") and n != "TurtleError"]
