import { useEffect, useImperativeHandle, useRef } from 'react'
import { closeBrackets, closeBracketsKeymap, snippet } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { EditorState, StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, drawSelection, highlightSpecialChars, keymap, lineNumbers } from '@codemirror/view'
import { tags } from '@lezer/highlight'

const colours = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword], color: '#b3261a', fontWeight: '700' },
  { tag: [tags.string, tags.special(tags.string)], color: '#1a6e35' },
  { tag: [tags.number, tags.bool, tags.null], color: '#1550ab', fontWeight: '700' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName))], color: '#7a3aa8' },
  { tag: tags.comment, color: '#5f6b80', fontStyle: 'italic' },
])

// Which line is the train on? Painted by the page, not by the child's typing.
const setMark = StateEffect.define()
const mark = StateField.define({
  create: () => Decoration.none,
  update(marks, change) {
    let next = marks.map(change.changes)
    for (const effect of change.effects) {
      if (!effect.is(setMark)) continue
      const { line, tone } = effect.value
      next = line > 0 && line <= change.state.doc.lines
        ? Decoration.set([Decoration.line({ class: `line-${tone}` }).range(change.state.doc.line(line).from)])
        : Decoration.none
    }
    return next
  },
  provide: (field) => EditorView.decorations.from(field),
})

export default function Editor({ ref, code, onChange, onGo, line, tone }) {
  const home = useRef(null)
  const view = useRef(null)
  const calls = useRef({})
  useEffect(() => { calls.current = { onChange, onGo } })

  useEffect(() => {
    view.current = new EditorView({
      parent: home.current,
      state: EditorState.create({
        doc: code,
        extensions: [
          lineNumbers(), history(), drawSelection(), highlightSpecialChars(), indentOnInput(), bracketMatching(), closeBrackets(),
          indentUnit.of('    '), python(), syntaxHighlighting(colours), mark,
          EditorView.contentAttributes.of({ 'aria-label': 'Your Python code. Press Escape then Tab to leave the editor.', spellcheck: 'false' }),
          keymap.of([
            { key: 'Mod-Enter', run: () => { calls.current.onGo(); return true } },
            ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab,
          ]),
          EditorView.updateListener.of((update) => { if (update.docChanged) calls.current.onChange(update.state.doc.toString()) }),
        ],
      }),
    })
    return () => view.current.destroy()
    // The editor owns its text after the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const doc = view.current.state.doc
    const effects = [setMark.of({ line: line || 0, tone })]
    if (line > 0 && line <= doc.lines) effects.push(EditorView.scrollIntoView(doc.line(line).from, { y: 'nearest', yMargin: 40 }))
    view.current.dispatch({ effects })
  }, [line, tone])

  useImperativeHandle(ref, () => ({
    replace(text) {
      view.current.dispatch({ changes: { from: 0, to: view.current.state.doc.length, insert: text }, selection: { anchor: 0 } })
    },
    // Adds a ready-made line under the cursor, tucked inside if the line above opens a block.
    insert(template) {
      const editor = view.current
      let current = editor.state.doc.lineAt(editor.state.selection.main.head)
      if (current.text.trim()) {
        const indent = /^\s*/.exec(current.text)[0] + (/:\s*(#.*)?$/.test(current.text) ? '    ' : '')
        editor.dispatch({ changes: { from: current.to, insert: `\n${indent}` }, selection: { anchor: current.to + 1 + indent.length } })
        current = editor.state.doc.lineAt(editor.state.selection.main.head)
      }
      snippet(template)(editor, null, current.to, current.to)
      editor.focus()
    },
  }), [])

  return <div className="editor" ref={home} />
}
