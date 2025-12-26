import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Edit, Trash2, Save, X, Tag } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface TagType {
  id: string;
  name: string;
  slug: string;
}

const TagManager = () => {
  const { toast } = useToast();
  const [tags, setTags] = useState<TagType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagType | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      const { data, error } = await supabase
        .from("tags")
        .select("*")
        .order("name");

      if (error) throw error;
      setTags(data || []);
    } catch (error) {
      console.error("Error fetching tags:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\u0980-\u09FF\s]/g, "")
      .replace(/\s+/g, "-")
      .substring(0, 50);
  };

  const handleOpenDialog = (tag?: TagType) => {
    if (tag) {
      setEditingTag(tag);
      setName(tag.name);
    } else {
      setEditingTag(null);
      setName("");
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingTag(null);
    setName("");
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "ট্যাগের নাম লিখুন",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      const tagData = {
        name: name.trim(),
        slug: generateSlug(name),
      };

      if (editingTag) {
        const { error } = await supabase
          .from("tags")
          .update(tagData)
          .eq("id", editingTag.id);

        if (error) throw error;

        toast({
          title: "সফল!",
          description: "ট্যাগ আপডেট হয়েছে",
        });
      } else {
        const { error } = await supabase
          .from("tags")
          .insert([tagData]);

        if (error) throw error;

        toast({
          title: "সফল!",
          description: "নতুন ট্যাগ তৈরি হয়েছে",
        });
      }

      handleCloseDialog();
      fetchTags();
    } catch (error) {
      console.error("Error saving tag:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ট্যাগ সেভ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tagId: string) => {
    if (!confirm("আপনি কি এই ট্যাগ ডিলিট করতে চান?")) return;

    try {
      const { error } = await supabase
        .from("tags")
        .delete()
        .eq("id", tagId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "ট্যাগ ডিলিট হয়েছে",
      });

      fetchTags();
    } catch (error) {
      console.error("Error deleting tag:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ট্যাগ ডিলিট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground font-bengali">
            ট্যাগ ম্যানেজমেন্ট
          </h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => handleOpenDialog()}>
          <Plus className="w-4 h-4" />
          নতুন
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-4">লোড হচ্ছে...</p>
      ) : tags.length === 0 ? (
        <p className="text-muted-foreground text-center py-4">কোন ট্যাগ নেই</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="group flex items-center gap-1 bg-secondary/50 rounded-full px-3 py-1.5"
            >
              <span className="text-sm text-foreground">{tag.name}</span>
              <button
                onClick={() => handleOpenDialog(tag)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
              >
                <Edit className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleDelete(tag.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-bengali">
              {editingTag ? "ট্যাগ এডিট করুন" : "নতুন ট্যাগ"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="tag-name">নাম</Label>
              <Input
                id="tag-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ট্যাগের নাম"
                className="mt-2"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={handleCloseDialog}>
                <X className="w-4 h-4" />
                বাতিল
              </Button>
              <Button variant="hero" onClick={handleSave} disabled={saving}>
                <Save className="w-4 h-4" />
                {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TagManager;
