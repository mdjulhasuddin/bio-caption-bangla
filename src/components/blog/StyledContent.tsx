import { useEffect, useRef, useMemo } from "react";
import { toast } from "sonner";
import DOMPurify from "dompurify";

interface StyledContentProps {
  content: string;
}

const StyledContent = ({ content }: StyledContentProps) => {
  const contentRef = useRef<HTMLDivElement>(null);

  const contentWithHeadingIds = useMemo(() => {
    // Ensure headings have stable IDs so TOC anchors work reliably
    try {
      // First sanitize the HTML content to prevent XSS attacks
      const sanitizedContent = DOMPurify.sanitize(content, {
        ADD_TAGS: ['iframe'], // Allow iframes for embeds like YouTube
        ADD_ATTR: ['target', 'rel', 'allowfullscreen', 'frameborder', 'allow'], // Allow common link/iframe attributes
        ALLOW_DATA_ATTR: true, // Allow data-* attributes
      });
      
      const parser = new DOMParser();
      const doc = parser.parseFromString(sanitizedContent, "text/html");
      const headings = doc.querySelectorAll("h1, h2, h3, h4, h5, h6");
      headings.forEach((heading, index) => {
        heading.setAttribute("id", `heading-${index}`);
      });
      return doc.body.innerHTML;
    } catch {
      // Even on error, sanitize the content
      return DOMPurify.sanitize(content);
    }
  }, [content]);

  const copyQuoteText = (blockquote: HTMLElement) => {
    const textContent = blockquote.querySelector('p')?.textContent || blockquote.textContent || "";
    navigator.clipboard.writeText(textContent.trim()).then(() => {
      toast.success("স্ট্যাটাস কপি হয়েছে!");
    });
  };

  useEffect(() => {
    if (!contentRef.current) return;

    // Process blockquotes for one-click copy
    const blockquotes = contentRef.current.querySelectorAll("blockquote");
    blockquotes.forEach((blockquote, index) => {
      if (blockquote.querySelector(".quote-copy-btn")) return;

      const id = `quote-${index}`;
      blockquote.setAttribute("data-quote-id", id);

      // Add copy button
      const copyBtn = document.createElement("button");
      copyBtn.className = "quote-copy-btn";
      copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>কপি</span>`;
      copyBtn.title = "স্ট্যাটাস কপি করুন";

      copyBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const textContent = blockquote.querySelector('p')?.textContent || blockquote.textContent || "";
        navigator.clipboard.writeText(textContent.trim()).then(() => {
          copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>কপি হয়েছে!</span>`;
          copyBtn.classList.add("copied");
          toast.success("স্ট্যাটাস কপি হয়েছে!");
          setTimeout(() => {
            copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>কপি</span>`;
            copyBtn.classList.remove("copied");
          }, 2000);
        });
      });

      blockquote.appendChild(copyBtn);

      // Add click hint
      const hint = document.createElement("span");
      hint.className = "copy-hint";
      hint.textContent = "ক্লিক করে কপি করুন";
      blockquote.appendChild(hint);

      // Make entire blockquote clickable for copy
      blockquote.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).closest('.quote-copy-btn')) return;
        copyQuoteText(blockquote as HTMLElement);
        copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>কপি হয়েছে!</span>`;
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>কপি</span>`;
          copyBtn.classList.remove("copied");
        }, 2000);
      });
    });

    // Process code blocks for copy functionality
    const codeBlocks = contentRef.current.querySelectorAll("pre code");
    codeBlocks.forEach((codeBlock, index) => {
      const pre = codeBlock.parentElement;
      if (!pre || pre.querySelector(".code-copy-btn")) return;

      const id = `code-${index}`;
      pre.setAttribute("data-code-id", id);
      pre.style.position = "relative";

      const copyBtn = document.createElement("button");
      copyBtn.className = "code-copy-btn";
      copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
      copyBtn.title = "কপি করুন";

      copyBtn.addEventListener("click", () => {
        const text = codeBlock.textContent || "";
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
          toast.success("কোড কপি হয়েছে!");
          setTimeout(() => {
            copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
          }, 2000);
        });
      });

      pre.appendChild(copyBtn);
    });
  }, [contentWithHeadingIds]);

  return (
    <div
      ref={contentRef}
      className="styled-blog-content"
      dangerouslySetInnerHTML={{ __html: contentWithHeadingIds }}
    />
  );
};

export default StyledContent;
