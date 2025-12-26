import { LucideIcon } from "lucide-react";

interface PlatformCardProps {
  name: string;
  icon: LucideIcon;
  color: string;
  isSelected?: boolean;
  onClick?: () => void;
}

const PlatformCard = ({ name, icon: Icon, color, isSelected, onClick }: PlatformCardProps) => {
  return (
    <button
      onClick={onClick}
      className={`
        group relative p-5 rounded-2xl border-2 transition-all duration-300
        ${isSelected 
          ? "border-primary bg-primary/5 shadow-glow scale-[1.02]" 
          : "border-border bg-card hover:border-primary/50 hover:shadow-soft hover:scale-[1.02]"
        }
      `}
    >
      <div className="flex flex-col items-center gap-3">
        <div 
          className={`
            w-14 h-14 rounded-xl flex items-center justify-center transition-smooth
            ${isSelected ? "shadow-glow" : "group-hover:shadow-soft"}
          `}
          style={{ backgroundColor: `${color}20` }}
        >
          <Icon className="w-7 h-7" style={{ color }} />
        </div>
        <span className="font-medium text-foreground text-sm">{name}</span>
      </div>
      
      {isSelected && (
        <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-primary animate-pulse-soft" />
      )}
    </button>
  );
};

export default PlatformCard;
