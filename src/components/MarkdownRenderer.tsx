import React from 'react';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 text-[12px] font-mono bg-[#121218] border border-white/[0.12] rounded-[2px] text-[#E4E4EA]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="my-2.5 p-3.5 rounded-[2px] bg-[#070709] border border-white/[0.09] font-mono text-xs text-[#E4E4EA] overflow-x-auto"
          >
            {codeLines.join('\n')}
          </pre>
        );
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      return;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      blocks.push(<div key={`sp-${idx}`} className="h-2" />);
      return;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4
          key={`h3-${idx}`}
          className="text-sm font-medium text-white pt-2.5 pb-1 border-b border-white/[0.07]"
        >
          {renderInlineFormatting(trimmed.slice(4))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const text = trimmed.replace(/^#+\s+/, '');
      blocks.push(
        <h3 key={`h2-${idx}`} className="text-base font-medium text-white pt-2.5 pb-1">
          {renderInlineFormatting(text)}
        </h3>
      );
      return;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
      blocks.push(
        <div
          key={`ol-${idx}`}
          className="flex items-start gap-2.5 text-sm text-[#D4D4DC] pl-1 py-0.5"
        >
          <span className="font-mono text-xs text-[#E11D74] pt-0.5 shrink-0 tabular-nums">
            {match?.[1]}
          </span>
          <span className="leading-relaxed">
            {renderInlineFormatting(match?.[2] || trimmed)}
          </span>
        </div>
      );
      return;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      blocks.push(
        <div
          key={`ul-${idx}`}
          className="flex items-start gap-2.5 text-sm text-[#D4D4DC] pl-1 py-0.5"
        >
          <span className="text-[#64646E] pt-0.5 shrink-0">—</span>
          <span className="leading-relaxed">{renderInlineFormatting(trimmed.slice(2))}</span>
        </div>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="text-sm text-[#D4D4DC] leading-relaxed">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });

  return <div className="space-y-0.5">{blocks}</div>;
}
