import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { 
  Download, Upload, Database, Loader2, AlertCircle, CheckCircle, 
  Lock, Eye, EyeOff, Settings, Clock, Calendar, FileText, 
  HardDrive, Info, Layers, RefreshCw, Plus
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface BackupData {
  version: string;
  created_at: string;
  encrypted: boolean;
  selected_tables: string[];
  posts?: any[];
  categories?: any[];
  tags?: any[];
  post_tags?: any[];
  comments?: any[];
  user_statuses?: any[];
  app_settings?: any[];
  profiles?: any[];
  post_reactions?: any[];
  image_generations?: any[];
  user_roles?: any[];
  site_settings?: any[];
  fallback_bios?: any[];
  fallback_image_templates?: any[];
  moods?: any[];
  platforms?: any[];
  stat_offsets?: any[];
  fallback_usage?: any[];
}

interface BackupMetadata {
  version: string;
  created_at: string;
  encrypted: boolean;
  selected_tables: string[];
  item_counts: Record<string, number>;
  total_items: number;
  file_size: string;
}

interface AutoBackupSettings {
  enabled: boolean;
  frequency: "daily" | "weekly" | "monthly";
  last_backup: string | null;
  password: string;
  selected_tables: string[];
}

interface TableOption {
  id: string;
  label: string;
  description: string;
  count?: number;
  category: "content" | "user" | "settings";
}

type RestoreMode = "replace" | "merge" | "skip";

// Encryption utilities using Web Crypto API
const deriveKey = async (password: string, salt: ArrayBuffer): Promise<CryptoKey> => {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );
  
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

// Helper function to convert Uint8Array to base64 (handles large arrays)
const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
};

// Helper function to convert base64 to Uint8Array
const base64ToUint8Array = (base64: string): Uint8Array => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const encryptData = async (data: string, password: string): Promise<string> => {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt.buffer as ArrayBuffer);
  
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    key,
    encoder.encode(data)
  );
  
  // Combine salt + iv + encrypted data
  const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(new Uint8Array(encrypted), salt.length + iv.length);
  
  // Convert to base64 using chunked approach
  return uint8ArrayToBase64(combined);
};

const decryptData = async (encryptedBase64: string, password: string): Promise<string> => {
  const decoder = new TextDecoder();
  const combined = base64ToUint8Array(encryptedBase64);
  
  const salt = combined.slice(0, 16);
  const iv = combined.slice(16, 28);
  const data = combined.slice(28);
  
  const key = await deriveKey(password, salt.buffer as ArrayBuffer);
  
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv },
    key,
    data
  );
  
  return decoder.decode(decrypted);
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const tableOptions: TableOption[] = [
  // Content tables
  { id: "posts", label: "পোস্ট", description: "সকল ব্লগ পোস্ট", category: "content" },
  { id: "categories", label: "ক্যাটাগরি", description: "পোস্ট ক্যাটাগরি", category: "content" },
  { id: "tags", label: "ট্যাগ", description: "পোস্ট ট্যাগসমূহ", category: "content" },
  { id: "post_tags", label: "পোস্ট-ট্যাগ সম্পর্ক", description: "পোস্ট ও ট্যাগের সংযোগ", category: "content" },
  { id: "comments", label: "মন্তব্য", description: "পোস্টের মন্তব্যসমূহ", category: "content" },
  { id: "post_reactions", label: "রিয়েকশন", description: "পোস্টের লাইক/রিয়েকশন", category: "content" },
  
  // User tables
  { id: "profiles", label: "ইউজার প্রোফাইল", description: "ইউজারদের প্রোফাইল তথ্য", category: "user" },
  { id: "user_statuses", label: "ইউজার স্ট্যাটাস", description: "ইউজারদের স্ট্যাটাস আপডেট", category: "user" },
  { id: "image_generations", label: "ইমেজ জেনারেশন", description: "AI দিয়ে তৈরি ইমেজ রেকর্ড", category: "user" },
  { id: "user_roles", label: "ইউজার রোল", description: "ইউজারদের অ্যাডমিন/ইউজার রোল", category: "user" },
  { id: "fallback_usage", label: "ফলব্যাক ইউসেজ", description: "বায়ো জেনারেশন ট্র্যাকিং", category: "user" },
  
  // Settings tables
  { id: "app_settings", label: "অ্যাপ সেটিংস", description: "অ্যাপ্লিকেশন সেটিংস", category: "settings" },
  { id: "site_settings", label: "সাইট সেটিংস", description: "হেডার, ফুটার, কালার সেটিংস", category: "settings" },
  { id: "platforms", label: "প্ল্যাটফর্ম", description: "সোশ্যাল মিডিয়া প্ল্যাটফর্ম", category: "settings" },
  { id: "moods", label: "মুড", description: "বায়ো স্টাইল/মুড অপশন", category: "settings" },
  { id: "fallback_bios", label: "ফলব্যাক বায়ো", description: "প্রি-সেট বায়ো টেমপ্লেট", category: "settings" },
  { id: "fallback_image_templates", label: "ইমেজ টেমপ্লেট", description: "ফলব্যাক ইমেজ টেমপ্লেট", category: "settings" },
  { id: "stat_offsets", label: "স্ট্যাট অফসেট", description: "পাবলিক পরিসংখ্যান অফসেট", category: "settings" },
];

const AUTO_BACKUP_STORAGE_KEY = "auto_backup_settings";

const DataBackupRestore = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [downloadDialogOpen, setDownloadDialogOpen] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState(0);
  const [restoreStatus, setRestoreStatus] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [decryptPassword, setDecryptPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isEncryptedFile, setIsEncryptedFile] = useState(false);
  const [selectedTables, setSelectedTables] = useState<string[]>(tableOptions.map(t => t.id));
  const [tableCounts, setTableCounts] = useState<Record<string, number>>({});
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>("merge");
  const [restoreStats, setRestoreStats] = useState<{ added: number; updated: number; skipped: number }>({ added: 0, updated: 0, skipped: 0 });
  
  // Backup metadata preview state
  const [backupMetadata, setBackupMetadata] = useState<BackupMetadata | null>(null);
  const [loadingMetadata, setLoadingMetadata] = useState(false);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  
  // Auto backup settings state
  const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings>({
    enabled: false,
    frequency: "weekly",
    last_backup: null,
    password: "",
    selected_tables: tableOptions.map(t => t.id),
  });
  const [showAutoBackupPassword, setShowAutoBackupPassword] = useState(false);

  // Load auto backup settings from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(AUTO_BACKUP_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setAutoBackupSettings(parsed);
      } catch (e) {
        console.error("Error loading auto backup settings:", e);
      }
    }
  }, []);

  // Save auto backup settings to localStorage
  const saveAutoBackupSettings = (settings: AutoBackupSettings) => {
    setAutoBackupSettings(settings);
    localStorage.setItem(AUTO_BACKUP_STORAGE_KEY, JSON.stringify(settings));
  };

  // Check and run auto backup if needed
  useEffect(() => {
    if (!autoBackupSettings.enabled || !autoBackupSettings.password) return;

    const checkAutoBackup = async () => {
      const now = new Date();
      const lastBackup = autoBackupSettings.last_backup 
        ? new Date(autoBackupSettings.last_backup) 
        : null;

      let shouldBackup = false;
      
      if (!lastBackup) {
        shouldBackup = true;
      } else {
        const diffMs = now.getTime() - lastBackup.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        
        switch (autoBackupSettings.frequency) {
          case "daily":
            shouldBackup = diffDays >= 1;
            break;
          case "weekly":
            shouldBackup = diffDays >= 7;
            break;
          case "monthly":
            shouldBackup = diffDays >= 30;
            break;
        }
      }

      if (shouldBackup) {
        await performAutoBackup();
      }
    };

    checkAutoBackup();
  }, [autoBackupSettings.enabled, autoBackupSettings.frequency]);

  const performAutoBackup = async () => {
    try {
      const backupData: BackupData = {
        version: "3.0",
        created_at: new Date().toISOString(),
        encrypted: true,
        selected_tables: autoBackupSettings.selected_tables,
      };

      // Fetch selected tables
      for (const tableId of autoBackupSettings.selected_tables) {
        const { data } = await supabase.from(tableId as any).select("*");
        (backupData as any)[tableId] = data || [];
      }

      // Encrypt and download
      const jsonData = JSON.stringify(backupData);
      const encryptedData = await encryptData(jsonData, autoBackupSettings.password);

      const encryptedBackup = {
        encrypted: true,
        version: "3.0",
        data: encryptedData,
      };

      const blob = new Blob([JSON.stringify(encryptedBackup)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `auto-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Update last backup time
      saveAutoBackupSettings({
        ...autoBackupSettings,
        last_backup: new Date().toISOString(),
      });

      toast({
        title: "অটো ব্যাকআপ সম্পন্ন",
        description: "স্বয়ংক্রিয় ব্যাকআপ ডাউনলোড হয়েছে",
      });
    } catch (error) {
      console.error("Auto backup error:", error);
      toast({
        title: "অটো ব্যাকআপ ব্যর্থ",
        description: "স্বয়ংক্রিয় ব্যাকআপ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const fetchTableCounts = async () => {
    setLoadingCounts(true);
    try {
      const counts: Record<string, number> = {};
      
      const tableIds = tableOptions.map(t => t.id);
      const results = await Promise.all(
        tableIds.map(tableId => 
          supabase.from(tableId as any).select("id", { count: "exact", head: true })
        )
      );
      
      tableIds.forEach((tableId, index) => {
        counts[tableId] = results[index].count || 0;
      });
      
      setTableCounts(counts);
    } catch (error) {
      console.error("Error fetching counts:", error);
    } finally {
      setLoadingCounts(false);
    }
  };

  const handleOpenDownloadDialog = () => {
    setDownloadDialogOpen(true);
    fetchTableCounts();
  };

  const toggleTable = (tableId: string) => {
    setSelectedTables(prev => 
      prev.includes(tableId) 
        ? prev.filter(t => t !== tableId)
        : [...prev, tableId]
    );
  };

  const toggleAutoBackupTable = (tableId: string) => {
    const newTables = autoBackupSettings.selected_tables.includes(tableId)
      ? autoBackupSettings.selected_tables.filter(t => t !== tableId)
      : [...autoBackupSettings.selected_tables, tableId];
    
    saveAutoBackupSettings({
      ...autoBackupSettings,
      selected_tables: newTables,
    });
  };

  const selectAll = () => {
    setSelectedTables(tableOptions.map(t => t.id));
  };

  const deselectAll = () => {
    setSelectedTables([]);
  };

  const selectByCategory = (category: "content" | "user" | "settings") => {
    const categoryTables = tableOptions.filter(t => t.category === category).map(t => t.id);
    setSelectedTables(prev => {
      const otherTables = prev.filter(t => !tableOptions.find(opt => opt.id === t && opt.category === category));
      return [...otherTables, ...categoryTables];
    });
  };

  const handleDownload = async () => {
    if (password !== confirmPassword) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "পাসওয়ার্ড মিলছে না",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে",
        variant: "destructive",
      });
      return;
    }

    if (selectedTables.length === 0) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "অন্তত একটি টেবিল সিলেক্ট করুন",
        variant: "destructive",
      });
      return;
    }

    setDownloading(true);
    try {
      const backupData: BackupData = {
        version: "3.0",
        created_at: new Date().toISOString(),
        encrypted: true,
        selected_tables: selectedTables,
      };

      // Fetch only selected tables
      for (const tableId of selectedTables) {
        const { data } = await supabase.from(tableId as any).select("*");
        (backupData as any)[tableId] = data || [];
      }

      // Encrypt the backup data
      const jsonData = JSON.stringify(backupData);
      const encryptedData = await encryptData(jsonData, password);

      // Create encrypted backup file
      const encryptedBackup = {
        encrypted: true,
        version: "3.0",
        data: encryptedData,
      };

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(encryptedBackup)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `backup-encrypted-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const totalItems = Object.values(backupData).filter(Array.isArray).reduce((acc, arr) => acc + arr.length, 0);
      
      toast({
        title: "সফল!",
        description: `এনক্রিপ্টেড ব্যাকআপ ডাউনলোড হয়েছে (${selectedTables.length} টেবিল, ${totalItems} আইটেম)`,
      });

      setDownloadDialogOpen(false);
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Backup error:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ব্যাকআপ ডাউনলোড করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setDownloading(false);
    }
  };

  const parseBackupMetadata = async (file: File, password?: string): Promise<BackupMetadata | null> => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      
      let backupData: BackupData;
      
      if (parsed.encrypted === true && typeof parsed.data === "string") {
        if (!password) {
          // Return partial metadata for encrypted files without password
          return {
            version: parsed.version || "unknown",
            created_at: "",
            encrypted: true,
            selected_tables: [],
            item_counts: {},
            total_items: 0,
            file_size: formatFileSize(file.size),
          };
        }
        
        const decryptedJson = await decryptData(parsed.data, password);
        backupData = JSON.parse(decryptedJson);
      } else {
        backupData = parsed;
      }

      const item_counts: Record<string, number> = {};
      let total_items = 0;

      for (const key of Object.keys(backupData)) {
        if (Array.isArray((backupData as any)[key])) {
          const count = (backupData as any)[key].length;
          item_counts[key] = count;
          total_items += count;
        }
      }

      return {
        version: backupData.version,
        created_at: backupData.created_at,
        encrypted: backupData.encrypted,
        selected_tables: backupData.selected_tables || [],
        item_counts,
        total_items,
        file_size: formatFileSize(file.size),
      };
    } catch (error) {
      console.error("Error parsing backup metadata:", error);
      return null;
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".json")) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "শুধুমাত্র JSON ফাইল আপলোড করা যাবে",
        variant: "destructive",
      });
      return;
    }

    setLoadingMetadata(true);
    setMetadataError(null);
    setBackupMetadata(null);
    setRestoreStats({ added: 0, updated: 0, skipped: 0 });

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const isEncrypted = parsed.encrypted === true && typeof parsed.data === "string";
      setIsEncryptedFile(isEncrypted);
      setPendingFile(file);
      
      // Try to get basic metadata
      const metadata = await parseBackupMetadata(file);
      if (metadata) {
        setBackupMetadata(metadata);
      }
      
      setRestoreDialogOpen(true);
    } catch {
      toast({
        title: "সমস্যা হয়েছে",
        description: "ফাইল পড়তে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setLoadingMetadata(false);
    }
  };

  const handleDecryptAndPreview = async () => {
    if (!pendingFile || !decryptPassword) return;
    
    setLoadingMetadata(true);
    setMetadataError(null);
    
    try {
      const metadata = await parseBackupMetadata(pendingFile, decryptPassword);
      if (metadata && metadata.created_at) {
        setBackupMetadata(metadata);
        setMetadataError(null);
      } else {
        setMetadataError("ভুল পাসওয়ার্ড বা ফাইল corrupted");
      }
    } catch (error) {
      setMetadataError("ভুল পাসওয়ার্ড বা ফাইল corrupted");
    } finally {
      setLoadingMetadata(false);
    }
  };

  // Smart merge/upsert function for each table
  const restoreTableData = async (
    tableName: string, 
    data: any[], 
    mode: RestoreMode,
    uniqueKey: string = "id"
  ): Promise<{ added: number; updated: number; skipped: number }> => {
    let added = 0, updated = 0, skipped = 0;
    
    if (!data || data.length === 0) return { added, updated, skipped };

    if (mode === "replace") {
      // Delete existing and insert new
      await supabase.from(tableName as any).delete().neq("id", "00000000-0000-0000-0000-000000000000");
      
      // Clean data before insert
      const cleanedData = data.map(item => {
        const { search_vector, ...rest } = item;
        // For posts, set author_id to null to avoid FK constraint
        if (tableName === "posts" && rest.author_id) {
          return { ...rest, author_id: null };
        }
        return rest;
      });
      
      const { error } = await supabase.from(tableName as any).insert(cleanedData);
      if (!error) added = data.length;
      return { added, updated, skipped };
    }

    // For merge and skip modes
    for (const item of data) {
      const { search_vector, ...cleanItem } = item;
      const itemToUse = tableName === "posts" ? { ...cleanItem, author_id: null } : cleanItem;
      
      // Check if exists
      const { data: existing } = await supabase
        .from(tableName as any)
        .select("id")
        .eq(uniqueKey, item[uniqueKey])
        .maybeSingle();
      
      if (existing) {
        if (mode === "merge") {
          // Update existing
          const { error } = await supabase
            .from(tableName as any)
            .update(itemToUse)
            .eq(uniqueKey, item[uniqueKey]);
          if (!error) updated++;
        } else {
          // Skip existing
          skipped++;
        }
      } else {
        // Insert new
        const { error } = await supabase.from(tableName as any).insert(itemToUse);
        if (!error) added++;
      }
    }
    
    return { added, updated, skipped };
  };

  // Special restore for tables with different unique keys
  const restoreWithUniqueKey = async (
    tableName: string,
    data: any[],
    mode: RestoreMode,
    uniqueKey: string
  ): Promise<{ added: number; updated: number; skipped: number }> => {
    let added = 0, updated = 0, skipped = 0;
    
    if (!data || data.length === 0) return { added, updated, skipped };

    if (mode === "replace") {
      await supabase.from(tableName as any).delete().neq("id", "00000000-0000-0000-0000-000000000000");
      const { error } = await supabase.from(tableName as any).insert(data);
      if (!error) added = data.length;
      return { added, updated, skipped };
    }

    for (const item of data) {
      const { data: existing } = await supabase
        .from(tableName as any)
        .select("id")
        .eq(uniqueKey, item[uniqueKey])
        .maybeSingle();
      
      if (existing) {
        if (mode === "merge") {
          const { error } = await supabase
            .from(tableName as any)
            .update(item)
            .eq(uniqueKey, item[uniqueKey]);
          if (!error) updated++;
        } else {
          skipped++;
        }
      } else {
        const { error } = await supabase.from(tableName as any).insert(item);
        if (!error) added++;
      }
    }
    
    return { added, updated, skipped };
  };

  const handleRestore = async () => {
    if (!pendingFile) return;

    if (isEncryptedFile && decryptPassword.length < 6) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "পাসওয়ার্ড দিন",
        variant: "destructive",
      });
      return;
    }

    setRestoring(true);
    setRestoreProgress(0);
    setRestoreStatus("ফাইল পড়া হচ্ছে...");
    setRestoreStats({ added: 0, updated: 0, skipped: 0 });

    let totalAdded = 0, totalUpdated = 0, totalSkipped = 0;

    try {
      const text = await pendingFile.text();
      const parsed = JSON.parse(text);
      
      let backupData: BackupData;

      if (parsed.encrypted === true && typeof parsed.data === "string") {
        setRestoreStatus("ডিক্রিপ্ট করা হচ্ছে...");
        try {
          const decryptedJson = await decryptData(parsed.data, decryptPassword);
          backupData = JSON.parse(decryptedJson);
        } catch (decryptError) {
          toast({
            title: "সমস্যা হয়েছে",
            description: "ভুল পাসওয়ার্ড বা ফাইল corrupted",
            variant: "destructive",
          });
          setRestoring(false);
          return;
        }
      } else {
        backupData = parsed;
      }

      if (!backupData.version) {
        throw new Error("Invalid backup file format");
      }

      const tablesToRestore = backupData.selected_tables || Object.keys(backupData).filter(k => Array.isArray((backupData as any)[k]));
      const totalTables = tablesToRestore.length;
      let processedTables = 0;

      const updateProgress = () => {
        processedTables++;
        setRestoreProgress(Math.round((processedTables / totalTables) * 100));
      };

      // Restore each table with appropriate unique key
      const tableConfigs: { table: string; uniqueKey: string; label: string }[] = [
        { table: "categories", uniqueKey: "id", label: "ক্যাটাগরি" },
        { table: "tags", uniqueKey: "id", label: "ট্যাগ" },
        { table: "posts", uniqueKey: "id", label: "পোস্ট" },
        { table: "post_tags", uniqueKey: "id", label: "পোস্ট-ট্যাগ" },
        { table: "comments", uniqueKey: "id", label: "মন্তব্য" },
        { table: "post_reactions", uniqueKey: "id", label: "রিয়েকশন" },
        { table: "profiles", uniqueKey: "user_id", label: "প্রোফাইল" },
        { table: "user_statuses", uniqueKey: "id", label: "স্ট্যাটাস" },
        { table: "image_generations", uniqueKey: "id", label: "ইমেজ জেনারেশন" },
        { table: "user_roles", uniqueKey: "id", label: "ইউজার রোল" },
        { table: "app_settings", uniqueKey: "key", label: "অ্যাপ সেটিংস" },
        { table: "site_settings", uniqueKey: "setting_key", label: "সাইট সেটিংস" },
        { table: "platforms", uniqueKey: "id", label: "প্ল্যাটফর্ম" },
        { table: "moods", uniqueKey: "id", label: "মুড" },
        { table: "fallback_bios", uniqueKey: "id", label: "ফলব্যাক বায়ো" },
        { table: "fallback_image_templates", uniqueKey: "id", label: "ইমেজ টেমপ্লেট" },
        { table: "stat_offsets", uniqueKey: "stat_key", label: "স্ট্যাট অফসেট" },
        { table: "fallback_usage", uniqueKey: "id", label: "ফলব্যাক ইউসেজ" },
      ];

      for (const config of tableConfigs) {
        const tableData = (backupData as any)[config.table];
        if (tableData && tablesToRestore.includes(config.table)) {
          setRestoreStatus(`${config.label} রিস্টোর হচ্ছে...`);
          
          try {
            const stats = config.uniqueKey === "id" 
              ? await restoreTableData(config.table, tableData, restoreMode)
              : await restoreWithUniqueKey(config.table, tableData, restoreMode, config.uniqueKey);
            
            totalAdded += stats.added;
            totalUpdated += stats.updated;
            totalSkipped += stats.skipped;
          } catch (error) {
            console.warn(`${config.table} restore warning:`, error);
          }
          
          updateProgress();
        }
      }

      setRestoreProgress(100);
      setRestoreStatus("সম্পন্ন!");
      setRestoreStats({ added: totalAdded, updated: totalUpdated, skipped: totalSkipped });

      const modeText = restoreMode === "replace" ? "প্রতিস্থাপন" : restoreMode === "merge" ? "মার্জ" : "স্কিপ";
      
      toast({
        title: "সফল!",
        description: `রিস্টোর সম্পন্ন (${modeText}): ${totalAdded} নতুন, ${totalUpdated} আপডেট, ${totalSkipped} স্কিপ`,
      });

      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error("Restore error:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ব্যাকআপ রিস্টোর করতে সমস্যা হয়েছে। ফাইল ফরম্যাট চেক করুন।",
        variant: "destructive",
      });
      setRestoring(false);
      setRestoreDialogOpen(false);
    } finally {
      setPendingFile(null);
      setDecryptPassword("");
      setBackupMetadata(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case "daily": return "প্রতিদিন";
      case "weekly": return "সাপ্তাহিক";
      case "monthly": return "মাসিক";
      default: return frequency;
    }
  };

  const getNextBackupDate = () => {
    if (!autoBackupSettings.last_backup) return "এখনও ব্যাকআপ হয়নি";
    
    const lastBackup = new Date(autoBackupSettings.last_backup);
    let nextBackup = new Date(lastBackup);
    
    switch (autoBackupSettings.frequency) {
      case "daily":
        nextBackup.setDate(nextBackup.getDate() + 1);
        break;
      case "weekly":
        nextBackup.setDate(nextBackup.getDate() + 7);
        break;
      case "monthly":
        nextBackup.setMonth(nextBackup.getMonth() + 1);
        break;
    }
    
    return formatDate(nextBackup.toISOString());
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "content": return "কন্টেন্ট";
      case "user": return "ইউজার";
      case "settings": return "সেটিংস";
      default: return category;
    }
  };

  const getRestoreModeDescription = (mode: RestoreMode) => {
    switch (mode) {
      case "replace": return "পুরানো ডাটা মুছে নতুন ডাটা দিয়ে প্রতিস্থাপন করবে";
      case "merge": return "নতুন ডাটা যোগ করবে এবং পুরানো ডাটা আপডেট করবে";
      case "skip": return "শুধু নতুন ডাটা যোগ করবে, পুরানো ডাটা অপরিবর্তিত থাকবে";
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
          <Database className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">ডাটা ব্যাকআপ ও রিস্টোর</h3>
          <p className="text-sm text-muted-foreground">
            সিলেক্টিভ এনক্রিপ্টেড ব্যাকআপ ডাউনলোড বা স্মার্ট মার্জ রিস্টোর করুন
          </p>
        </div>
      </div>

      <Tabs defaultValue="manual" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="manual" className="gap-2">
            <Download className="w-4 h-4" />
            ম্যানুয়াল ব্যাকআপ
          </TabsTrigger>
          <TabsTrigger value="auto" className="gap-2">
            <Clock className="w-4 h-4" />
            অটো ব্যাকআপ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleOpenDownloadDialog}
              disabled={downloading}
              className="flex-1"
              variant="outline"
            >
              <Lock className="w-4 h-4" />
              ব্যাকআপ ডাউনলোড
            </Button>

            <div className="flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileSelect}
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={restoring}
                className="w-full"
                variant="outline"
              >
                <Upload className="w-4 h-4" />
                ব্যাকআপ রিস্টোর
              </Button>
            </div>
          </div>

          {/* Quick category buttons */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="cursor-pointer hover:bg-primary/20" onClick={() => selectByCategory("content")}>
              <Layers className="w-3 h-3 mr-1" />
              কন্টেন্ট ডাটা
            </Badge>
            <Badge variant="secondary" className="cursor-pointer hover:bg-primary/20" onClick={() => selectByCategory("user")}>
              <Layers className="w-3 h-3 mr-1" />
              ইউজার ডাটা
            </Badge>
            <Badge variant="secondary" className="cursor-pointer hover:bg-primary/20" onClick={() => selectByCategory("settings")}>
              <Layers className="w-3 h-3 mr-1" />
              সেটিংস ডাটা
            </Badge>
          </div>
        </TabsContent>

        <TabsContent value="auto" className="space-y-4">
          <div className="space-y-4">
            {/* Enable/Disable Toggle */}
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="space-y-0.5">
                <Label className="text-base">অটো ব্যাকআপ</Label>
                <p className="text-sm text-muted-foreground">
                  নির্দিষ্ট সময় পর পর স্বয়ংক্রিয় ব্যাকআপ ডাউনলোড হবে
                </p>
              </div>
              <Switch
                checked={autoBackupSettings.enabled}
                onCheckedChange={(checked) =>
                  saveAutoBackupSettings({ ...autoBackupSettings, enabled: checked })
                }
              />
            </div>

            {autoBackupSettings.enabled && (
              <>
                {/* Frequency Selection */}
                <div className="space-y-2">
                  <Label>ব্যাকআপ ফ্রিকোয়েন্সি</Label>
                  <Select
                    value={autoBackupSettings.frequency}
                    onValueChange={(value: "daily" | "weekly" | "monthly") =>
                      saveAutoBackupSettings({ ...autoBackupSettings, frequency: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">প্রতিদিন</SelectItem>
                      <SelectItem value="weekly">সাপ্তাহিক</SelectItem>
                      <SelectItem value="monthly">মাসিক</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <Label>এনক্রিপশন পাসওয়ার্ড</Label>
                  <div className="relative">
                    <Input
                      type={showAutoBackupPassword ? "text" : "password"}
                      value={autoBackupSettings.password}
                      onChange={(e) =>
                        saveAutoBackupSettings({ ...autoBackupSettings, password: e.target.value })
                      }
                      placeholder="কমপক্ষে ৬ অক্ষর"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAutoBackupPassword(!showAutoBackupPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showAutoBackupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {autoBackupSettings.password.length > 0 && autoBackupSettings.password.length < 6 && (
                    <p className="text-xs text-destructive">পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে</p>
                  )}
                </div>

                {/* Table Selection */}
                <div className="space-y-2">
                  <Label>ব্যাকআপ করা টেবিলসমূহ</Label>
                  <ScrollArea className="h-[150px] border rounded-lg p-3">
                    <div className="space-y-2">
                      {tableOptions.map((table) => (
                        <label
                          key={table.id}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                        >
                          <Checkbox
                            checked={autoBackupSettings.selected_tables.includes(table.id)}
                            onCheckedChange={() => toggleAutoBackupTable(table.id)}
                          />
                          <span className="text-sm">{table.label}</span>
                          <Badge variant="outline" className="text-xs ml-auto">
                            {getCategoryLabel(table.category)}
                          </Badge>
                        </label>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                {/* Status Info */}
                <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">শেষ ব্যাকআপ:</span>
                    <span className="font-medium">
                      {autoBackupSettings.last_backup 
                        ? formatDate(autoBackupSettings.last_backup)
                        : "এখনও হয়নি"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">পরবর্তী ব্যাকআপ:</span>
                    <span className="font-medium">{getNextBackupDate()}</span>
                  </div>
                </div>

                {/* Manual Trigger */}
                <Button
                  onClick={performAutoBackup}
                  disabled={autoBackupSettings.password.length < 6}
                  className="w-full"
                  variant="outline"
                >
                  <Download className="w-4 h-4" />
                  এখনই ব্যাকআপ করুন
                </Button>
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Download Dialog with Password and Table Selection */}
      <Dialog open={downloadDialogOpen} onOpenChange={setDownloadDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" />
              সিলেক্টিভ ব্যাকআপ
            </DialogTitle>
            <DialogDescription>
              কোন ডাটা ব্যাকআপ করতে চান সিলেক্ট করুন এবং একটি পাসওয়ার্ড দিন।
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Table Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>ডাটা সিলেক্ট করুন</Label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={selectAll} className="h-7 text-xs">
                    সব সিলেক্ট
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll} className="h-7 text-xs">
                    সব বাদ দিন
                  </Button>
                </div>
              </div>

              {/* Category Quick Select */}
              <div className="flex flex-wrap gap-2 mb-2">
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary/10"
                  onClick={() => selectByCategory("content")}
                >
                  কন্টেন্ট
                </Badge>
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary/10"
                  onClick={() => selectByCategory("user")}
                >
                  ইউজার
                </Badge>
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary/10"
                  onClick={() => selectByCategory("settings")}
                >
                  সেটিংস
                </Badge>
              </div>
              
              <ScrollArea className="h-[200px] border rounded-lg p-3">
                <div className="space-y-2">
                  {tableOptions.map((table) => (
                    <label
                      key={table.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    >
                      <Checkbox
                        checked={selectedTables.includes(table.id)}
                        onCheckedChange={() => toggleTable(table.id)}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{table.label}</span>
                          {loadingCounts ? (
                            <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                          ) : (
                            <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                              {tableCounts[table.id] || 0}
                            </span>
                          )}
                          <Badge variant="outline" className="text-xs ml-auto">
                            {getCategoryLabel(table.category)}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{table.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </ScrollArea>
              
              <p className="text-xs text-muted-foreground">
                সিলেক্টেড: {selectedTables.length}/{tableOptions.length} টেবিল
              </p>
            </div>

            {/* Password Fields */}
            <div className="space-y-2">
              <Label htmlFor="password">পাসওয়ার্ড</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষর"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">পাসওয়ার্ড নিশ্চিত করুন</Label>
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="আবার পাসওয়ার্ড দিন"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setDownloadDialogOpen(false);
                  setPassword("");
                  setConfirmPassword("");
                }}
              >
                বাতিল
              </Button>
              <Button
                onClick={handleDownload}
                disabled={downloading || password.length < 6 || selectedTables.length === 0}
              >
                {downloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {downloading ? "ডাউনলোড হচ্ছে..." : "ডাউনলোড করুন"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Restore Confirmation Dialog with Metadata Preview */}
      <Dialog open={restoreDialogOpen} onOpenChange={(open) => {
        setRestoreDialogOpen(open);
        if (!open) {
          setBackupMetadata(null);
          setMetadataError(null);
          setRestoreStats({ added: 0, updated: 0, skipped: 0 });
        }
      }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {restoring ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                <FileText className="w-5 h-5 text-primary" />
              )}
              {restoring ? "রিস্টোর চলছে..." : "স্মার্ট রিস্টোর"}
            </DialogTitle>
          </DialogHeader>

          {restoring ? (
            <div className="space-y-4 pt-4">
              <Progress value={restoreProgress} className="h-2" />
              <p className="text-center text-sm">{restoreStatus}</p>
              {restoreProgress === 100 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2 text-green-600">
                    <CheckCircle className="w-5 h-5" />
                    <span>রিস্টোর সম্পন্ন!</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <Plus className="w-4 h-4 mx-auto text-green-600 mb-1" />
                      <p className="text-lg font-bold text-green-600">{restoreStats.added}</p>
                      <p className="text-xs text-muted-foreground">নতুন যোগ</p>
                    </div>
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                      <RefreshCw className="w-4 h-4 mx-auto text-blue-600 mb-1" />
                      <p className="text-lg font-bold text-blue-600">{restoreStats.updated}</p>
                      <p className="text-xs text-muted-foreground">আপডেট</p>
                    </div>
                    <div className="p-2 bg-gray-500/10 rounded-lg">
                      <AlertCircle className="w-4 h-4 mx-auto text-gray-600 mb-1" />
                      <p className="text-lg font-bold text-gray-600">{restoreStats.skipped}</p>
                      <p className="text-xs text-muted-foreground">স্কিপ</p>
                    </div>
                  </div>
                  <p className="text-center text-sm text-muted-foreground">পেজ রিলোড হবে...</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Info */}
              <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-primary" />
                  <span className="font-medium">ফাইলের তথ্য</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">ফাইলের নাম:</span>
                    <p className="font-medium truncate">{pendingFile?.name}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">সাইজ:</span>
                    <p className="font-medium">{backupMetadata?.file_size || formatFileSize(pendingFile?.size || 0)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={isEncryptedFile ? "default" : "secondary"}>
                    {isEncryptedFile ? "🔒 এনক্রিপ্টেড" : "🔓 আনএনক্রিপ্টেড"}
                  </Badge>
                </div>
              </div>

              {/* Password Input for Encrypted Files */}
              {isEncryptedFile && (
                <div className="space-y-2">
                  <Label htmlFor="decryptPassword">ডিক্রিপশন পাসওয়ার্ড</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="decryptPassword"
                        type={showPassword ? "text" : "password"}
                        value={decryptPassword}
                        onChange={(e) => setDecryptPassword(e.target.value)}
                        placeholder="ব্যাকআপের পাসওয়ার্ড দিন"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={handleDecryptAndPreview}
                      disabled={decryptPassword.length < 6 || loadingMetadata}
                    >
                      {loadingMetadata ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                      প্রিভিউ
                    </Button>
                  </div>
                  {metadataError && (
                    <p className="text-sm text-destructive">{metadataError}</p>
                  )}
                </div>
              )}

              {/* Metadata Preview */}
              {backupMetadata && backupMetadata.created_at && (
                <div className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-primary" />
                    <span className="font-medium">ব্যাকআপের বিস্তারিত</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">তৈরির তারিখ:</span>
                      <p className="font-medium">{formatDate(backupMetadata.created_at)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">ভার্সন:</span>
                      <p className="font-medium">{backupMetadata.version}</p>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm text-muted-foreground">মোট আইটেম:</span>
                    <p className="text-lg font-bold text-primary">{backupMetadata.total_items}</p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-sm text-muted-foreground">টেবিল অনুযায়ী আইটেম:</span>
                    <ScrollArea className="h-[120px]">
                      <div className="grid grid-cols-2 gap-1">
                        {Object.entries(backupMetadata.item_counts).map(([table, count]) => {
                          const tableInfo = tableOptions.find(t => t.id === table);
                          return (
                            <div key={table} className="flex justify-between text-sm p-1.5 rounded bg-muted/50">
                              <span>{tableInfo?.label || table}</span>
                              <Badge variant="secondary" className="text-xs">{count}</Badge>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {/* Restore Mode Selection */}
              <div className="space-y-3">
                <Label>রিস্টোর মোড</Label>
                <RadioGroup value={restoreMode} onValueChange={(v) => setRestoreMode(v as RestoreMode)}>
                  <div className="space-y-2">
                    <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                      <RadioGroupItem value="merge" id="merge" className="mt-1" />
                      <div>
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 text-blue-600" />
                          <span className="font-medium">মার্জ (Merge)</span>
                          <Badge variant="default" className="text-xs">প্রস্তাবিত</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">নতুন ডাটা যোগ করবে এবং পুরানো ডাটা আপডেট করবে</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                      <RadioGroupItem value="skip" id="skip" className="mt-1" />
                      <div>
                        <div className="flex items-center gap-2">
                          <Plus className="w-4 h-4 text-green-600" />
                          <span className="font-medium">শুধু নতুন যোগ করুন (Add Only)</span>
                        </div>
                        <p className="text-sm text-muted-foreground">শুধু নতুন ডাটা যোগ করবে, পুরানো ডাটা অপরিবর্তিত থাকবে</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 p-3 border border-destructive/30 rounded-lg cursor-pointer hover:bg-destructive/5 transition-colors">
                      <RadioGroupItem value="replace" id="replace" className="mt-1" />
                      <div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-destructive" />
                          <span className="font-medium text-destructive">প্রতিস্থাপন (Replace)</span>
                        </div>
                        <p className="text-sm text-muted-foreground">পুরানো ডাটা মুছে নতুন ডাটা দিয়ে প্রতিস্থাপন করবে</p>
                      </div>
                    </label>
                  </div>
                </RadioGroup>
              </div>

              {/* Warning for replace mode */}
              {restoreMode === "replace" && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <div className="flex gap-2">
                    <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-destructive">সতর্কতা!</p>
                      <p className="text-muted-foreground">
                        এই অপারেশন ব্যাকআপে থাকা টেবিলের সমস্ত বর্তমান ডাটা মুছে ফেলবে এবং পূর্বাবস্থায় ফেরানো যাবে না।
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Info for merge/skip mode */}
              {restoreMode !== "replace" && (
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="flex gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-green-700 dark:text-green-500">নিরাপদ রিস্টোর</p>
                      <p className="text-muted-foreground">
                        {getRestoreModeDescription(restoreMode)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Cross-site restore warning */}
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                <div className="flex gap-2">
                  <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-amber-700 dark:text-amber-500">অন্য ওয়েবসাইট থেকে রিস্টোর করছেন?</p>
                    <p className="text-muted-foreground">
                      ইউজার-নির্দিষ্ট ডেটা (প্রোফাইল, স্ট্যাটাস, ইমেজ জেনারেশন) রিস্টোর নাও হতে পারে কারণ সেই ইউজাররা এই ডাটাবেজে নেই।
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setRestoreDialogOpen(false);
                    setPendingFile(null);
                    setDecryptPassword("");
                    setBackupMetadata(null);
                    setMetadataError(null);
                  }}
                >
                  বাতিল
                </Button>
                <Button
                  variant={restoreMode === "replace" ? "destructive" : "default"}
                  onClick={handleRestore}
                  disabled={isEncryptedFile && decryptPassword.length < 6}
                >
                  {restoreMode === "replace" ? "প্রতিস্থাপন করুন" : restoreMode === "merge" ? "মার্জ করুন" : "যোগ করুন"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DataBackupRestore;
