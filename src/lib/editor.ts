import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import {
  markdown,
  markdownKeymap,
  markdownLanguage,
} from "@codemirror/lang-markdown";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import {
  type EditorState,
  RangeSetBuilder,
  StateField,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  placeholder,
  WidgetType,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";

// matches the sizes in globals.css
const heading = (fontSize: string, lineHeight: string) => ({
  fontFamily: "var(--font-display)",
  fontSize,
  lineHeight,
});
const highlight = HighlightStyle.define([
  { tag: tags.heading1, ...heading("2.25rem", "2.5rem") },
  { tag: tags.heading2, ...heading("1.875rem", "2rem") },
  { tag: tags.heading3, ...heading("1.5rem", "1.5rem") },
  { tag: tags.strong, fontWeight: "bold" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: tags.url, color: "LinkText" },
  { tag: tags.processingInstruction, opacity: "0.5" },
]);

// footnotes would otherwise be mistaken for links, since "[^1]: word" looks the
// same as "[name]: url"
const language = markdown({
  base: markdownLanguage,
  extensions: {
    remove: ["LinkReference"],
    defineNodes: [
      { name: "Footnote", style: tags.url },
      { name: "FootnoteMark", style: tags.processingInstruction },
    ],
    parseInline: [
      {
        name: "Footnote",
        before: "Link",
        parse(cx, _, start) {
          const [match] =
            cx.slice(start, cx.end).match(/^\[\^[^\s\]]+\]/) ?? [];
          if (!match) return -1;
          const end = start + match.length;
          const marks = [
            cx.elt("FootnoteMark", start, start + 2),
            cx.elt("FootnoteMark", end - 1, end),
          ];
          return cx.addElement(cx.elt("Footnote", start, end, marks));
        },
      },
    ],
  },
});

class ImageWidget extends WidgetType {
  constructor(readonly name: string) {
    super();
  }
  eq(other: ImageWidget) {
    return other.name === this.name;
  }
  toDOM(view: EditorView) {
    const image = document.createElement("img");
    image.src = `/admin/api/images/${this.name}`;
    image.onload = () => view.requestMeasure();
    return image;
  }
}

// shows images below their markdown, and makes blank lines as tall as the
// space between paragraphs
function decorate(state: EditorState) {
  const builder = new RangeSetBuilder<Decoration>();
  for (let i = 1; i <= state.doc.lines; i++) {
    const line = state.doc.line(i);
    if (!line.length && state.doc.length)
      builder.add(line.from, line.from, Decoration.line({ class: "blank" }));
    const name = line.text.match(/^!\[.*\]\(~\/assets\/([\w.-]+)\)/)?.[1];
    if (name) {
      const widget = new ImageWidget(name);
      builder.add(
        line.to,
        line.to,
        Decoration.widget({ widget, block: true, side: 1 }),
      );
    }
  }
  return builder.finish();
}
const decorations = StateField.define<DecorationSet>({
  create: decorate,
  update: (value, tr) => (tr.docChanged ? decorate(tr.state) : value),
  provide: (field) => EditorView.decorations.from(field),
});

// responds with the name it was saved as, if it worked
export async function uploadImage(file: File) {
  const [, name, extension] = file.name.match(/(.*)\.(\w+)$/) ?? [];
  const id = crypto.randomUUID().slice(0, 4);
  const path = `${name.replace(/\W+/g, "-")}-${id}.${extension.toLowerCase()}`;
  const res = await fetch(`/admin/api/images/${path}`, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  }).catch(() => null);
  if (res?.ok) return path;
  alert(
    `Couldn't upload ${file.name}: ${(await res?.text()) ?? "lost connection"}`,
  );
}

function insertImages(view: EditorView, files?: FileList) {
  const images = Array.from(files ?? []).filter((file) =>
    file.type.startsWith("image/"),
  );
  for (const image of images)
    uploadImage(image).then((path) => {
      if (path)
        view.dispatch(view.state.replaceSelection(`![](~/assets/${path})`));
    });
  return images.length > 0;
}

export function createEditor(
  parent: Element,
  doc: string,
  onChange: (view: EditorView) => void,
) {
  return new EditorView({
    parent,
    doc,
    extensions: [
      history(),
      keymap.of([...markdownKeymap, ...defaultKeymap, ...historyKeymap]),
      language,
      syntaxHighlighting(highlight),
      decorations,
      placeholder("Write something..."),
      EditorView.lineWrapping,
      // leaves room for the footer that's always at the bottom of the window
      EditorView.scrollMargins.of(() => ({ bottom: 160 })),
      EditorView.contentAttributes.of({ spellcheck: "true" }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChange(update.view);
      }),
      EditorView.domEventHandlers({
        paste: (event, view) => insertImages(view, event.clipboardData?.files),
        drop: (event, view) => insertImages(view, event.dataTransfer?.files),
      }),
    ],
  });
}
