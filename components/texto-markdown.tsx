"use client"

import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"

// Markdown de textos editables (Términos y Condiciones). react-markdown no
// interpreta HTML crudo, así que lo que se escriba nunca inyecta código.
// remark-breaks: un Enter simple también corta la línea, como en el panel.
const COMPONENTES: Components = {
  h1: ({ children }) => (
    <h2 className="mb-4 mt-10 text-2xl font-bold text-white first:mt-0 sm:text-3xl">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h3 className="mb-3 mt-8 text-xl font-bold text-white first:mt-0 sm:text-2xl">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mb-2 mt-6 text-lg font-semibold text-white first:mt-0">
      {children}
    </h4>
  ),
  h4: ({ children }) => (
    <h5 className="mb-2 mt-5 font-semibold text-white first:mt-0">{children}</h5>
  ),
  p: ({ children }) => <p className="mb-4 last:mb-0">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-white">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#ff5c7e] underline underline-offset-2 hover:text-white"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-1.5 pl-6 marker:text-[#ff0040]">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-1.5 pl-6 marker:text-[#ff0040]">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mb-4 border-l-2 border-[#ff0040]/60 pl-4 italic text-gray-400">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-8 border-gray-800" />,
  table: ({ children }) => (
    <div className="mb-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-base">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-gray-700 bg-white/5 px-3 py-2 font-semibold text-white">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-gray-800 px-3 py-2">{children}</td>
  ),
  code: ({ children }) => (
    <code className="rounded bg-white/10 px-1.5 py-0.5 text-[0.9em]">
      {children}
    </code>
  ),
}

export function TextoMarkdown({ texto }: { texto: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={COMPONENTES}>
      {texto}
    </ReactMarkdown>
  )
}
