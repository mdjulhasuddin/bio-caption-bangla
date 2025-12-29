import { useState, useEffect } from "react";
import { List, ChevronDown, ChevronUp, Hash, ArrowRight, BookOpen } from "lucide-react";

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
  // Default to collapsed on mobile (screen width < 640px)
  const [isExpanded, setIsExpanded] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 640;
    }
    return true;
  });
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

  // Match content font size (1.125rem = 18px base)
  const getTextSizeClass = () => {
    return 'text-lg sm:text-xl lg:text-2xl';
  };

  // Color themes for different heading levels
  const getLevelColor = (level: number, index: number) => {
    const colors = [
      'from-blue-500/20 to-cyan-500/10 border-blue-500/40 hover:border-blue-500/70',
      'from-purple-500/20 to-pink-500/10 border-purple-500/40 hover:border-purple-500/70',
      'from-emerald-500/20 to-teal-500/10 border-emerald-500/40 hover:border-emerald-500/70',
      'from-orange-500/20 to-amber-500/10 border-orange-500/40 hover:border-orange-500/70',
      'from-rose-500/20 to-red-500/10 border-rose-500/40 hover:border-rose-500/70',
      'from-indigo-500/20 to-violet-500/10 border-indigo-500/40 hover:border-indigo-500/70',
    ];
    return colors[index % colors.length];
  };

  const getDotColor = (index: number) => {
    const colors = [
      'bg-gradient-to-br from-blue-500 to-blue-600',
      'bg-gradient-to-br from-purple-500 to-purple-600',
      'bg-gradient-to-br from-emerald-500 to-emerald-600',
      'bg-gradient-to-br from-orange-500 to-orange-600',
      'bg-gradient-to-br from-rose-500 to-rose-600',
      'bg-gradient-to-br from-indigo-500 to-indigo-600',
    ];
    return colors[index % colors.length];
  };

  return (
    <nav className="relative overflow-hidden rounded-xl sm:rounded-2xl lg:rounded-3xl mb-4 sm:mb-6 lg:mb-8 group touch-manipulation">
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/30 to-accent/5 dark:from-primary/10 dark:via-secondary/20 dark:to-accent/10" />
      
      {/* Decorative elements - hidden on mobile for performance */}
      <div className="hidden sm:block absolute top-0 right-0 w-24 sm:w-32 lg:w-40 h-24 sm:h-32 lg:h-40 bg-gradient-to-bl from-primary/10 to-transparent rounded-full blur-2xl transform translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-700" />
      <div className="hidden sm:block absolute bottom-0 left-0 w-20 sm:w-24 lg:w-32 h-20 sm:h-24 lg:h-32 bg-gradient-to-tr from-accent/10 to-transparent rounded-full blur-2xl transform -translate-x-4 translate-y-4 group-hover:scale-150 transition-transform duration-700" />
      
      {/* Glass effect border */}
      <div className="absolute inset-0 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-border/40 dark:border-border/25 backdrop-blur-sm" />
      
      {/* Main content container - responsive padding */}
      <div className="relative z-10 p-3 xs:p-4 sm:p-5 lg:p-6">
        {/* Header */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-between w-full text-left group/btn active:scale-[0.98] transition-transform duration-150"
        >
          <div className="flex items-center gap-2 xs:gap-3 sm:gap-4">
            {/* Animated icon container - responsive sizes */}
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-lg sm:rounded-xl blur-md sm:blur-lg group-hover/btn:blur-xl transition-all duration-300" />
              <div className="relative flex items-center justify-center w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 bg-gradient-to-br from-primary to-primary/80 rounded-lg sm:rounded-xl shadow-lg shadow-primary/25 group-hover/btn:shadow-primary/40 group-hover/btn:scale-105 transition-all duration-300">
                <BookOpen className="w-4 h-4 xs:w-5 xs:h-5 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-primary-foreground" />
              </div>
            </div>
            
            <div className="flex flex-col">
              <span className="font-bold text-foreground text-sm xs:text-base sm:text-lg lg:text-xl font-bengali tracking-wide">
                সূচিপত্র
              </span>
              <span className="text-[10px] xs:text-xs sm:text-sm text-muted-foreground flex items-center gap-1 xs:gap-1.5">
                <span className="inline-flex items-center justify-center w-4 h-4 xs:w-5 xs:h-5 text-[9px] xs:text-[10px] font-bold bg-primary/10 text-primary rounded-full">
                  {tocItems.length}
                </span>
                <span className="font-bengali">টি বিষয়</span>
              </span>
            </div>
          </div>
          
          {/* Toggle button - responsive */}
          <div className={`flex items-center justify-center w-7 h-7 xs:w-8 xs:h-8 sm:w-9 sm:h-9 rounded-lg bg-secondary/50 hover:bg-secondary active:bg-secondary/70 transition-all duration-300 ${isExpanded ? 'rotate-0' : 'rotate-180'}`}>
            <ChevronUp className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5 text-muted-foreground" />
          </div>
        </button>

        {/* Content list with animation */}
        <div className={`overflow-hidden transition-all duration-500 ease-out ${isExpanded ? 'max-h-[2000px] opacity-100 mt-3 xs:mt-4 sm:mt-5' : 'max-h-0 opacity-0 mt-0'}`}>
          {/* Progress line - responsive positioning */}
          <div className="absolute left-[18px] xs:left-[22px] sm:left-[26px] lg:left-[30px] top-[72px] xs:top-[80px] sm:top-[88px] lg:top-[96px] bottom-3 xs:bottom-4 sm:bottom-5 w-0.5 bg-gradient-to-b from-primary/30 via-accent/20 to-transparent rounded-full" />
          
          <ul className="space-y-1.5 xs:space-y-2 sm:space-y-2.5 relative">
            {tocItems.map((item, index) => {
              const isActive = activeId === item.id;
              const levelColor = getLevelColor(item.level, index);
              const dotColor = getDotColor(index);
              
              return (
                <li
                  key={index}
                  style={{ paddingLeft: `${(item.level - minLevel) * (window.innerWidth < 640 ? 8 : 12) + 4}px` }}
                  className="relative"
                >
                  <button
                    onClick={() => scrollToHeading(index, item.id)}
                    className={`
                      w-full text-left group/item relative
                      flex items-center gap-2 xs:gap-2.5 sm:gap-3
                      p-2 xs:p-2.5 sm:p-3 lg:p-3.5
                      rounded-lg xs:rounded-xl sm:rounded-xl
                      border border-transparent
                      bg-gradient-to-r ${levelColor}
                      active:scale-[0.98] hover:scale-[1.01] sm:hover:scale-[1.02]
                      hover:shadow-md sm:hover:shadow-lg
                      transition-all duration-300 ease-out
                      touch-manipulation
                      ${isActive ? 'ring-2 ring-primary/50 shadow-md sm:shadow-lg scale-[1.01] sm:scale-[1.02]' : ''}
                    `}
                  >
                    {/* Number badge - responsive */}
                    <div className={`
                      flex-shrink-0 flex items-center justify-center
                      w-5 h-5 xs:w-6 xs:h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8
                      rounded-md xs:rounded-lg
                      text-[10px] xs:text-xs sm:text-sm font-bold
                      ${isActive 
                        ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30' 
                        : `${dotColor} text-white shadow-md`
                      }
                      group-hover/item:scale-105 sm:group-hover/item:scale-110 transition-transform duration-300
                    `}>
                      {index + 1}
                    </div>
                    
                    {/* Text content - uniform size for all items */}
                    <span className={`
                      flex-1 min-w-0
                      ${getTextSizeClass()}
                      font-medium leading-tight
                      truncate font-bengali
                      ${isActive ? 'text-primary' : 'text-foreground/80'}
                      group-hover/item:text-primary transition-colors duration-300
                    `}
                    title={item.text}
                    >
                      {item.text}
                    </span>
                    
                    {/* Arrow indicator - responsive */}
                    <ArrowRight className={`
                      w-3 h-3 xs:w-3.5 xs:h-3.5 sm:w-4 sm:h-4 flex-shrink-0
                      ${isActive ? 'text-primary opacity-100 translate-x-0' : 'text-muted-foreground opacity-0 -translate-x-2'}
                      group-hover/item:opacity-100 group-hover/item:translate-x-0 group-hover/item:text-primary
                      transition-all duration-300
                    `} />
                    
                    {/* Hover glow effect */}
                    <div className="absolute inset-0 rounded-lg xs:rounded-xl bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300" />
                  </button>
                </li>
              );
            })}
          </ul>
          
          {/* Reading progress hint */}
          {activeId && (
            <div className="mt-3 xs:mt-4 pt-3 xs:pt-4 border-t border-border/30">
              <div className="flex items-center justify-between text-[10px] xs:text-xs text-muted-foreground">
                <span className="font-bengali">পড়া হয়েছে</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 xs:w-20 sm:w-24 h-1.5 xs:h-2 bg-secondary/50 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${((tocItems.findIndex(item => item.id === activeId) + 1) / tocItems.length) * 100}%` 
                      }}
                    />
                  </div>
                  <span className="font-mono font-medium">
                    {tocItems.findIndex(item => item.id === activeId) + 1}/{tocItems.length}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Footer hint when collapsed - clickable to expand */}
        {!isExpanded && (
          <button 
            onClick={() => setIsExpanded(true)}
            className="mt-3 xs:mt-4 w-full py-2 text-center group/expand"
          >
            <span className="text-sm sm:text-base font-medium text-primary font-bengali group-hover/expand:underline transition-all duration-300">
              বিস্তারিত দেখতে ক্লিক করুন ↑
            </span>
          </button>
        )}
      </div>
    </nav>
  );
};

export default TableOfContents;
