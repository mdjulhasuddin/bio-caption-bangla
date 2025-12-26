import { useState, useEffect } from "react";
import { List, ChevronDown, ChevronUp, Hash, ArrowRight } from "lucide-react";

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  content: string;
}

const TableOfContents = ({ content }: TableOfContentsProps) => {
  const [tocItems, setTocItems] = useState<TocItem[]>([]);
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    // Parse headings from HTML content
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, 'text/html');
    const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
    
    const items: TocItem[] = [];
    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.charAt(1));
      const text = heading.textContent || '';
      const id = `heading-${index}`;
      
      if (text.trim()) {
        items.push({ id, text, level });
      }
    });

    setTocItems(items);
  }, [content]);

  // Track active heading on scroll
  useEffect(() => {
    const handleScroll = () => {
      const contentEl = document.querySelector(".styled-blog-content");
      const headings = contentEl?.querySelectorAll("h1, h2, h3, h4, h5, h6");
      
      if (!headings) return;

      let currentActive = null;
      headings.forEach((heading, index) => {
        const rect = heading.getBoundingClientRect();
        if (rect.top <= 150) {
          currentActive = `heading-${index}`;
        }
      });

      setActiveId(currentActive);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [tocItems]);

  const scrollToHeading = (index: number, id?: string) => {
    const headerOffset = 100;

    const tryScroll = (el: HTMLElement) => {
      const elementPosition = el.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({ top: offsetPosition, behavior: "smooth" });
    };

    if (id) {
      const byId = document.getElementById(id) as HTMLElement | null;
      if (byId) {
        if (window.location.hash !== `#${id}`) {
          window.history.replaceState(null, "", `#${id}`);
        }
        requestAnimationFrame(() => tryScroll(byId));
        return;
      }
    }

    const contentEl = document.querySelector(".styled-blog-content") as HTMLElement | null;
    const headings = contentEl?.querySelectorAll("h1, h2, h3, h4, h5, h6");
    const target = (headings?.[index] as HTMLElement | undefined) || undefined;
    if (!target) return;

    if (id && window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }

    requestAnimationFrame(() => tryScroll(target));
  };

  if (tocItems.length === 0) {
    return null;
  }

  const minLevel = Math.min(...tocItems.map(item => item.level));

  // Color themes for different heading levels
  const getLevelColor = (level: number, index: number) => {
    const colors = [
      'from-blue-500/20 to-cyan-500/10 border-blue-500/50 hover:border-blue-500',
      'from-purple-500/20 to-pink-500/10 border-purple-500/50 hover:border-purple-500',
      'from-emerald-500/20 to-teal-500/10 border-emerald-500/50 hover:border-emerald-500',
      'from-orange-500/20 to-amber-500/10 border-orange-500/50 hover:border-orange-500',
      'from-rose-500/20 to-red-500/10 border-rose-500/50 hover:border-rose-500',
      'from-indigo-500/20 to-violet-500/10 border-indigo-500/50 hover:border-indigo-500',
    ];
    return colors[index % colors.length];
  };

  const getDotColor = (index: number) => {
    const colors = [
      'bg-blue-500',
      'bg-purple-500',
      'bg-emerald-500',
      'bg-orange-500',
      'bg-rose-500',
      'bg-indigo-500',
    ];
    return colors[index % colors.length];
  };

  return (
    <nav className="relative overflow-hidden rounded-2xl mb-8 group">
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/30 to-accent/5 dark:from-primary/10 dark:via-secondary/20 dark:to-accent/10" />
      
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/10 to-transparent rounded-full blur-2xl transform translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-700" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-accent/10 to-transparent rounded-full blur-2xl transform -translate-x-4 translate-y-4 group-hover:scale-150 transition-transform duration-700" />
      
      {/* Glass effect border */}
      <div className="absolute inset-0 rounded-2xl border border-border/50 dark:border-border/30 backdrop-blur-sm" />
      
      <div className="relative z-10 p-4 sm:p-5">
        {/* Header */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-between w-full text-left group/btn"
        >
          <div className="flex items-center gap-3">
            {/* Animated icon container */}
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover/btn:blur-lg transition-all duration-300" />
              <div className="relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 bg-gradient-to-br from-primary to-primary/80 rounded-xl shadow-lg shadow-primary/25 group-hover/btn:shadow-primary/40 group-hover/btn:scale-105 transition-all duration-300">
                <List className="w-5 h-5 text-primary-foreground" />
              </div>
            </div>
            
            <div className="flex flex-col">
              <span className="font-bold text-foreground text-base sm:text-lg font-bengali tracking-wide">
                সূচিপত্র
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className="inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold bg-primary/10 text-primary rounded-full">
                  {tocItems.length}
                </span>
                <span className="font-bengali">টি বিষয়</span>
              </span>
            </div>
          </div>
          
          {/* Toggle button */}
          <div className={`flex items-center justify-center w-8 h-8 rounded-lg bg-secondary/50 hover:bg-secondary transition-all duration-300 ${isExpanded ? 'rotate-0' : 'rotate-180'}`}>
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          </div>
        </button>

        {/* Content list with animation */}
        <div className={`overflow-hidden transition-all duration-500 ease-out ${isExpanded ? 'max-h-[2000px] opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'}`}>
          {/* Progress line */}
          <div className="absolute left-[22px] sm:left-[26px] top-[88px] bottom-5 w-0.5 bg-gradient-to-b from-primary/30 via-accent/20 to-transparent rounded-full" />
          
          <ul className="space-y-2 relative">
            {tocItems.map((item, index) => {
              const isActive = activeId === item.id;
              const levelColor = getLevelColor(item.level, index);
              const dotColor = getDotColor(index);
              
              return (
                <li
                  key={index}
                  style={{ paddingLeft: `${(item.level - minLevel) * 12 + 8}px` }}
                  className="relative"
                >
                  <button
                    onClick={() => scrollToHeading(index, item.id)}
                    className={`
                      w-full text-left group/item relative
                      flex items-center gap-3 p-2.5 sm:p-3 rounded-xl
                      border border-transparent
                      bg-gradient-to-r ${levelColor}
                      hover:scale-[1.02] hover:shadow-lg
                      transition-all duration-300 ease-out
                      ${isActive ? 'ring-2 ring-primary/50 shadow-lg scale-[1.02]' : ''}
                    `}
                  >
                    {/* Number badge */}
                    <div className={`
                      flex-shrink-0 flex items-center justify-center
                      w-6 h-6 sm:w-7 sm:h-7 rounded-lg text-xs font-bold
                      ${isActive 
                        ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30' 
                        : `${dotColor} text-white shadow-md`
                      }
                      group-hover/item:scale-110 transition-transform duration-300
                    `}>
                      {index + 1}
                    </div>
                    
                    {/* Text content */}
                    <span className={`
                      flex-1 text-sm sm:text-[15px] font-medium leading-relaxed
                      line-clamp-2 font-bengali
                      ${isActive ? 'text-primary' : 'text-foreground/80'}
                      group-hover/item:text-primary transition-colors duration-300
                    `}>
                      {item.text}
                    </span>
                    
                    {/* Arrow indicator */}
                    <ArrowRight className={`
                      w-4 h-4 flex-shrink-0
                      ${isActive ? 'text-primary opacity-100 translate-x-0' : 'text-muted-foreground opacity-0 -translate-x-2'}
                      group-hover/item:opacity-100 group-hover/item:translate-x-0 group-hover/item:text-primary
                      transition-all duration-300
                    `} />
                    
                    {/* Hover glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        
        {/* Footer hint when collapsed */}
        {!isExpanded && (
          <div className="mt-3 text-center">
            <span className="text-xs text-muted-foreground font-bengali">
              বিস্তারিত দেখতে ক্লিক করুন
            </span>
          </div>
        )}
      </div>
    </nav>
  );
};

export default TableOfContents;
