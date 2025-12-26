import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Edit, Trash2, Save, X, FolderOpen } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

const CategoryManager = () => {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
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

  const handleOpenDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setName(category.name);
      setDescription(category.description || "");
    } else {
      setEditingCategory(null);
      setName("");
      setDescription("");
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingCategory(null);
    setName("");
    setDescription("");
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "ক্যাটাগরির নাম লিখুন",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      const categoryData = {
        name: name.trim(),
        slug: generateSlug(name),
        description: description.trim() || null,
      };

      if (editingCategory) {
        const { error } = await supabase
          .from("categories")
          .update(categoryData)
          .eq("id", editingCategory.id);

        if (error) throw error;

        toast({
          title: "সফল!",
          description: "ক্যাটাগরি আপডেট হয়েছে",
        });
      } else {
        const { error } = await supabase
          .from("categories")
          .insert([categoryData]);

        if (error) throw error;

        toast({
          title: "সফল!",
          description: "নতুন ক্যাটাগরি তৈরি হয়েছে",
        });
      }

      handleCloseDialog();
      fetchCategories();
    } catch (error) {
      console.error("Error saving category:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ক্যাটাগরি সেভ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (categoryId: string) => {
    if (!confirm("আপনি কি এই ক্যাটাগরি ডিলিট করতে চান?")) return;

    try {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", categoryId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "ক্যাটাগরি ডিলিট হয়েছে",
      });

      fetchCategories();
    } catch (error) {
      console.error("Error deleting category:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ক্যাটাগরি ডিলিট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground font-bengali">
            ক্যাটাগরি ম্যানেজমেন্ট
          </h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => handleOpenDialog()}>
          <Plus className="w-4 h-4" />
          নতুন
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-4">লোড হচ্ছে...</p>
      ) : categories.length === 0 ? (
        <p className="text-muted-foreground text-center py-4">কোন ক্যাটাগরি নেই</p>
      ) : (
        <div className="space-y-2">
          {categories.map((category) => (
            <div
              key={category.id}
              className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
            >
              <div>
                <p className="font-medium text-foreground">{category.name}</p>
                {category.description && (
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenDialog(category)}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleDelete(category.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-bengali">
              {editingCategory ? "ক্যাটাগরি এডিট করুন" : "নতুন ক্যাটাগরি"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="cat-name">নাম</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ক্যাটাগরির নাম"
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="cat-desc">বিবরণ (ঐচ্ছিক)</Label>
              <Input
                id="cat-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="সংক্ষিপ্ত বিবরণ"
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

export default CategoryManager;
