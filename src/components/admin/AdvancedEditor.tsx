import { useEditor, EditorContent, Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Youtube from "@tiptap/extension-youtube";
import { useEffect, useState, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
  Link as LinkIcon,
  Unlink,
  Code,
  Minus,
  Image as ImageIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Highlighter,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Youtube as YoutubeIcon,
  Globe,
  MoreHorizontal,
  Paintbrush,
  Type,
  Palette,
  Eye,
  Code2,
  Save,
  Upload,
  FolderOpen,
  Link2,
  ChevronDown,
  ImagePlus,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AdvancedEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  onAutoSave?: () => void;
  lastSaved?: Date | null;
}

const TEXT_COLORS = [
  { label: "ডিফল্ট", color: "" },
  { label: "কালো", color: "#000000" },
  { label: "সাদা", color: "#FFFFFF" },
  { label: "লাল", color: "#EF4444" },
  { label: "কমলা", color: "#F97316" },
  { label: "হলুদ", color: "#EAB308" },
  { label: "সবুজ", color: "#22C55E" },
  { label: "নীল", color: "#3B82F6" },
  { label: "বেগুনি", color: "#A855F7" },
  { label: "গোলাপি", color: "#EC4899" },
];

const HIGHLIGHT_COLORS = [
  { label: "কোন হাইলাইট নেই", color: "" },
  { label: "হলুদ", color: "#FEF08A" },
  { label: "সবুজ", color: "#BBF7D0" },
  { label: "নীল", color: "#BFDBFE" },
  { label: "গোলাপি", color: "#FBCFE8" },
  { label: "বেগুনি", color: "#E9D5FF" },
];

const ToolButton = ({ 
  onClick, 
  isActive, 
  disabled, 
  tooltip, 
  children 
}: { 
  onClick: () => void; 
  isActive?: boolean; 
  disabled?: boolean;
  tooltip: string;
  children: React.ReactNode;
}) => (
  <TooltipProvider delayDuration={300}>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClick}
          disabled={disabled}
          className={`h-8 w-8 p-0 ${isActive ? "bg-primary/20 text-primary" : ""}`}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const Divider = () => <div className="w-px h-6 bg-border mx-1" />;

interface ImageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (url: string, alt?: string) => void;
  mode: "url" | "upload" | "photos";
}

const ImageInsertDialog = ({ open, onOpenChange, onInsert, mode }: ImageDialogProps) => {
  const [url, setUrl] = useState("");
  const [altText, setAltText] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUrlSubmit = () => {
    if (url) {
      onInsert(url, altText);
      setUrl("");
      setAltText("");
      setPreviewUrl("");
      onOpenChange(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setPreviewUrl(dataUrl);
        onInsert(dataUrl, file.name);
        onOpenChange(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    if (newUrl && (newUrl.startsWith("http://") || newUrl.startsWith("https://"))) {
      setPreviewUrl(newUrl);
    } else {
      setPreviewUrl("");
    }
  };

  const getTitle = () => {
    switch (mode) {
      case "upload": return "কম্পিউটার থেকে আপলোড করুন";
      case "photos": return "ফটো লাইব্রেরি";
      case "url": return "URL থেকে ছবি যোগ করুন";
      default: return "ছবি যোগ করুন";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImagePlus className="w-5 h-5" />
            {getTitle()}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {mode === "upload" && (
            <div className="space-y-4">
              <div 
                className="border-2 border-dashed border-primary/30 rounded-lg p-8 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-all"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-12 h-12 mx-auto mb-4 text-primary/60" />
                <p className="text-sm text-muted-foreground mb-2">
                  ছবি আপলোড করতে ক্লিক করুন অথবা ড্র্যাগ করুন
                </p>
                <p className="text-xs text-muted-foreground">
                  সাপোর্টেড ফরম্যাট: JPG, PNG, GIF, WebP
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
          )}

          {mode === "photos" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto p-2 bg-secondary/20 rounded-lg">
                {/* Placeholder for photo library - can be integrated with Supabase storage later */}
                <div className="aspect-square bg-secondary/50 rounded-lg flex items-center justify-center text-muted-foreground">
                  <FolderOpen className="w-8 h-8" />
                </div>
                <div className="col-span-2 flex items-center justify-center text-sm text-muted-foreground">
                  ফটো লাইব্রেরি শীঘ্রই আসছে...
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                এখনকার জন্য URL অথবা আপলোড অপশন ব্যবহার করুন
              </p>
            </div>
          )}

          {mode === "url" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="image-url">ছবির URL</Label>
                <Input
                  id="image-url"
                  placeholder="https://example.com/image.jpg"
                  value={url}
                  onChange={(e) => handleUrlChange(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alt-text">Alt টেক্সট (ঐচ্ছিক)</Label>
                <Input
                  id="alt-text"
                  placeholder="ছবির বিবরণ"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                />
              </div>
              {previewUrl && (
                <div className="space-y-2">
                  <Label>প্রিভিউ</Label>
                  <div className="border rounded-lg p-2 bg-secondary/20">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="max-h-[200px] mx-auto rounded object-contain"
                      onError={() => setPreviewUrl("")}
                    />
                  </div>
                </div>
              )}
              <Button onClick={handleUrlSubmit} disabled={!url} className="w-full">
                ছবি যোগ করুন
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const EditorToolbar = ({ editor, onImageInsert }: { editor: Editor | null; onImageInsert: (mode: "url" | "upload" | "photos") => void }) => {
  if (!editor) return null;

  const addLink = () => {
    const url = window.prompt("লিংক URL দিন:");
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  };

  const addYoutube = () => {
    const url = window.prompt("YouTube ভিডিও URL দিন:");
    if (url) {
      editor.chain().focus().setYoutubeVideo({ src: url }).run();
    }
  };

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  return (
    <div className="border-b border-border bg-secondary/30 rounded-t-lg">
      {/* First Row - Main Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 p-2 border-b border-border/50">
        {/* Undo/Redo */}
        <ToolButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} tooltip="পূর্বাবস্থা">
          <Undo className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} tooltip="পুনরায়">
          <Redo className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* Text Color */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 px-2 gap-1">
              <Palette className="w-4 h-4" />
              <span className="sr-only">টেক্সট কালার</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border border-border z-50">
            <div className="p-2 grid grid-cols-5 gap-1">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c.label}
                  onClick={() => c.color ? editor.chain().focus().setColor(c.color).run() : editor.chain().focus().unsetColor().run()}
                  className="w-6 h-6 rounded border border-border flex items-center justify-center hover:scale-110 transition-transform"
                  style={{ backgroundColor: c.color || "transparent" }}
                  title={c.label}
                >
                  {!c.color && <Type className="w-3 h-3" />}
                </button>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Highlight */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className={`h-8 px-2 gap-1 ${editor.isActive("highlight") ? "bg-primary/20" : ""}`}>
              <Highlighter className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border border-border z-50">
            <div className="p-2 grid grid-cols-3 gap-1">
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.label}
                  onClick={() => c.color ? editor.chain().focus().toggleHighlight({ color: c.color }).run() : editor.chain().focus().unsetHighlight().run()}
                  className="w-6 h-6 rounded border border-border hover:scale-110 transition-transform"
                  style={{ backgroundColor: c.color || "transparent" }}
                  title={c.label}
                />
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <Divider />

        {/* Headings Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 px-2 gap-1">
              <Type className="w-4 h-4" />
              <span className="text-xs hidden sm:inline">হেডিং</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border border-border z-50">
            <DropdownMenuItem onClick={() => editor.chain().focus().setParagraph().run()}>
              <Type className="w-4 h-4 mr-2" /> প্যারাগ্রাফ
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
              <Heading1 className="w-4 h-4 mr-2" /> হেডিং ১
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
              <Heading2 className="w-4 h-4 mr-2" /> হেডিং ২
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
              <Heading3 className="w-4 h-4 mr-2" /> হেডিং ৩
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}>
              <Heading4 className="w-4 h-4 mr-2" /> হেডিং ৪
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Divider />

        {/* Text Formatting */}
        <ToolButton onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive("bold")} tooltip="বোল্ড">
          <Bold className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive("italic")} tooltip="ইটালিক">
          <Italic className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive("underline")} tooltip="আন্ডারলাইন">
          <UnderlineIcon className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive("strike")} tooltip="স্ট্রাইকথ্রু">
          <Strikethrough className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* Alignment */}
        <ToolButton onClick={() => editor.chain().focus().setTextAlign("left").run()} isActive={editor.isActive({ textAlign: "left" })} tooltip="বামে">
          <AlignLeft className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().setTextAlign("center").run()} isActive={editor.isActive({ textAlign: "center" })} tooltip="মাঝে">
          <AlignCenter className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().setTextAlign("right").run()} isActive={editor.isActive({ textAlign: "right" })} tooltip="ডানে">
          <AlignRight className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().setTextAlign("justify").run()} isActive={editor.isActive({ textAlign: "justify" })} tooltip="জাস্টিফাই">
          <AlignJustify className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* More Options */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 px-2">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border border-border z-50">
            <DropdownMenuItem onClick={() => editor.chain().focus().toggleSubscript().run()}>
              <SubscriptIcon className="w-4 h-4 mr-2" /> সাবস্ক্রিপ্ট
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().toggleSuperscript().run()}>
              <SuperscriptIcon className="w-4 h-4 mr-2" /> সুপারস্ক্রিপ্ট
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Second Row - Insert Tools */}
      <div className="flex flex-wrap items-center gap-0.5 p-2">
        {/* Link */}
        <ToolButton onClick={addLink} isActive={editor.isActive("link")} tooltip="লিংক">
          <LinkIcon className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().unsetLink().run()} disabled={!editor.isActive("link")} tooltip="লিংক সরান">
          <Unlink className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* Image Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 px-2 gap-1">
              <ImageIcon className="w-4 h-4" />
              <ChevronDown className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border border-border z-50 min-w-[180px]">
            <DropdownMenuItem onClick={() => onImageInsert("upload")} className="cursor-pointer">
              <Upload className="w-4 h-4 mr-3" />
              Upload from computer
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onImageInsert("photos")} className="cursor-pointer">
              <FolderOpen className="w-4 h-4 mr-3" />
              Photos
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onImageInsert("url")} className="cursor-pointer">
              <Link2 className="w-4 h-4 mr-3" />
              By URL
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* YouTube */}
        <ToolButton onClick={addYoutube} tooltip="YouTube ভিডিও">
          <YoutubeIcon className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* Lists */}
        <ToolButton onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive("bulletList")} tooltip="বুলেট লিস্ট">
          <List className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive("orderedList")} tooltip="নম্বর লিস্ট">
          <ListOrdered className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* Quote & Code */}
        <ToolButton onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive("blockquote")} tooltip="উদ্ধৃতি">
          <Quote className="w-4 h-4" />
        </ToolButton>
        <ToolButton onClick={() => editor.chain().focus().toggleCodeBlock().run()} isActive={editor.isActive("codeBlock")} tooltip="কোড ব্লক">
          <Code className="w-4 h-4" />
        </ToolButton>

        <Divider />

        {/* Table */}
        <ToolButton onClick={insertTable} tooltip="টেবিল">
          <TableIcon className="w-4 h-4" />
        </ToolButton>

        {/* Horizontal Rule */}
        <ToolButton onClick={() => editor.chain().focus().setHorizontalRule().run()} tooltip="হরিজন্টাল লাইন">
          <Minus className="w-4 h-4" />
        </ToolButton>

        {/* Special Characters / Embed */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 px-2">
              <Globe className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border border-border z-50">
            <DropdownMenuItem onClick={() => editor.chain().focus().insertContent("©").run()}>
              © কপিরাইট
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertContent("™").run()}>
              ™ ট্রেডমার্ক
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertContent("®").run()}>
              ® রেজিস্টার্ড
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => editor.chain().focus().insertContent("→").run()}>
              → তীর চিহ্ন
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertContent("★").run()}>
              ★ তারকা
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertContent("•").run()}>
              • বুলেট
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

const AdvancedEditor = ({ content, onChange, placeholder, onAutoSave, lastSaved }: AdvancedEditorProps) => {
  const [activeTab, setActiveTab] = useState<"visual" | "code">("visual");
  const [codeContent, setCodeContent] = useState(content);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [imageDialogMode, setImageDialogMode] = useState<"url" | "upload" | "photos">("url");

  const handleImageInsert = useCallback((mode: "url" | "upload" | "photos") => {
    setImageDialogMode(mode);
    setImageDialogOpen(true);
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: "text-primary underline" },
      }),
      Image.configure({
        HTMLAttributes: { class: "max-w-full rounded-lg" },
      }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      Youtube.configure({
        width: 640,
        height: 360,
        HTMLAttributes: { class: "rounded-lg overflow-hidden" },
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class: "prose prose-sm sm:prose max-w-none min-h-[300px] p-4 focus:outline-none prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-em:text-foreground prose-blockquote:text-muted-foreground prose-blockquote:border-l-primary prose-code:text-primary prose-code:bg-secondary/50 prose-code:px-1 prose-code:rounded prose-a:text-primary prose-table:border-collapse prose-td:border prose-td:border-border prose-td:p-2 prose-th:border prose-th:border-border prose-th:p-2 prose-th:bg-secondary/50",
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
      setCodeContent(html);
      
      // Auto-save logic
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        onAutoSave?.();
      }, 5000); // Auto-save after 5 seconds of inactivity
    },
  });

  useEffect(() => {
    if (editor && activeTab === "visual" && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor, activeTab]);

  useEffect(() => {
    if (activeTab === "code") {
      setCodeContent(content);
    }
  }, [activeTab, content]);

  const handleCodeChange = (newCode: string) => {
    setCodeContent(newCode);
    onChange(newCode);
  };

  const applyCodeToVisual = () => {
    if (editor) {
      editor.commands.setContent(codeContent);
    }
    setActiveTab("visual");
  };

  const handleInsertImage = useCallback((url: string, alt?: string) => {
    if (editor) {
      editor.chain().focus().setImage({ src: url, alt: alt || "" }).run();
    }
  }, [editor]);

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-background">
      {/* Tab Switcher */}
      <div className="flex items-center justify-between bg-secondary/50 border-b border-border px-3 py-2">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "visual" | "code")} className="w-auto">
          <TabsList className="bg-background/50">
            <TabsTrigger value="visual" className="gap-2 text-xs px-3">
              <Eye className="w-3.5 h-3.5" />
              ভিজ্যুয়াল
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-2 text-xs px-3">
              <Code2 className="w-3.5 h-3.5" />
              কোড
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Auto-save indicator */}
        {lastSaved && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Save className="w-3.5 h-3.5" />
            <span>সর্বশেষ সেভ: {lastSaved.toLocaleTimeString("bn-BD")}</span>
          </div>
        )}
      </div>

      {/* Visual Editor */}
      {activeTab === "visual" && (
        <>
          <EditorToolbar editor={editor} onImageInsert={handleImageInsert} />
          <EditorContent editor={editor} />
        </>
      )}

      {/* Code Editor */}
      {activeTab === "code" && (
        <div className="p-2">
          <Textarea
            value={codeContent}
            onChange={(e) => handleCodeChange(e.target.value)}
            className="min-h-[400px] font-mono text-sm bg-secondary/20 border-0"
            placeholder="HTML কোড লিখুন..."
          />
          <div className="flex justify-end mt-2">
            <Button size="sm" onClick={applyCodeToVisual} variant="outline">
              প্রিভিউতে দেখুন
            </Button>
          </div>
        </div>
      )}

      {/* Image Insert Dialog */}
      <ImageInsertDialog
        open={imageDialogOpen}
        onOpenChange={setImageDialogOpen}
        onInsert={handleInsertImage}
        mode={imageDialogMode}
      />
    </div>
  );
};

export default AdvancedEditor;
