import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useSiteSetting } from '@/hooks/useSiteSettings';
import { toast } from 'sonner';
import { Bell, Send, Image, Link, Loader2 } from 'lucide-react';

const PushNotificationManager = () => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState('');
  const [image, setImage] = useState('');
  const [sending, setSending] = useState(false);

  const pushalertEnabled = useSiteSetting('pushalert_enabled');
  const pushalertWebsiteId = useSiteSetting('pushalert_website_id');

  const handleSendNotification = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error('টাইটেল এবং মেসেজ আবশ্যক');
      return;
    }

    if (pushalertEnabled !== 'true' || !pushalertWebsiteId) {
      toast.error('প্রথমে PushAlert সক্রিয় করুন এবং Website ID দিন');
      return;
    }

    setSending(true);

    try {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          title: title.trim(),
          message: message.trim(),
          url: url.trim() || undefined,
          icon: icon.trim() || undefined,
          image: image.trim() || undefined,
        },
      });

      if (error) throw error;

      if (data?.success) {
        toast.success('নোটিফিকেশন সফলভাবে পাঠানো হয়েছে!');
        // Clear form
        setTitle('');
        setMessage('');
        setUrl('');
        setIcon('');
        setImage('');
      } else {
        throw new Error(data?.error || 'নোটিফিকেশন পাঠাতে সমস্যা হয়েছে');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'নোটিফিকেশন পাঠাতে সমস্যা হয়েছে';
      console.error('Error sending notification:', error);
      toast.error(errorMessage);
    } finally {
      setSending(false);
    }
  };

  const isConfigured = pushalertEnabled === 'true' && pushalertWebsiteId;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          পুশ নোটিফিকেশন পাঠান
        </CardTitle>
        <CardDescription>
          সব সাবস্ক্রাইবারদের কাছে পুশ নোটিফিকেশন পাঠান
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConfigured && (
          <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-sm text-yellow-600 dark:text-yellow-400">
              ⚠️ প্রথমে "জেনারেল সেটিংস" → "ইন্টিগ্রেশন" ট্যাবে গিয়ে PushAlert সেটআপ করুন
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="notification-title">শিরোনাম *</Label>
          <Input
            id="notification-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="নোটিফিকেশনের শিরোনাম"
            disabled={!isConfigured}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notification-message">মেসেজ *</Label>
          <Textarea
            id="notification-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="নোটিফিকেশনের বিস্তারিত"
            rows={3}
            disabled={!isConfigured}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notification-url" className="flex items-center gap-2">
            <Link className="h-4 w-4" />
            লিংক (ঐচ্ছিক)
          </Label>
          <Input
            id="notification-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://yoursite.com/page"
            disabled={!isConfigured}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notification-icon" className="flex items-center gap-2">
            <Image className="h-4 w-4" />
            আইকন URL (ঐচ্ছিক)
          </Label>
          <Input
            id="notification-icon"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="https://yoursite.com/icon.png"
            disabled={!isConfigured}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notification-image" className="flex items-center gap-2">
            <Image className="h-4 w-4" />
            বড় ছবি URL (ঐচ্ছিক)
          </Label>
          <Input
            id="notification-image"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://yoursite.com/image.jpg"
            disabled={!isConfigured}
          />
        </div>

        <Button
          onClick={handleSendNotification}
          disabled={sending || !isConfigured || !title.trim() || !message.trim()}
          className="w-full"
        >
          {sending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              পাঠানো হচ্ছে...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              নোটিফিকেশন পাঠান
            </>
          )}
        </Button>

        <div className="p-4 bg-muted rounded-lg">
          <h4 className="font-medium text-sm mb-2">টিপস</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• শিরোনাম সংক্ষিপ্ত ও আকর্ষণীয় রাখুন (৫০ অক্ষরের কম)</li>
            <li>• মেসেজে মূল তথ্য দিন (১২০ অক্ষরের কম)</li>
            <li>• লিংক দিলে ইউজাররা ক্লিক করে সরাসরি সেই পেজে যাবে</li>
            <li>• ছবি দিলে নোটিফিকেশন আরও আকর্ষণীয় হবে</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default PushNotificationManager;
