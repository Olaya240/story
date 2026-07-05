import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { NewsItem } from "@story/shared";
import { MessageCircle, Pin, Plus, Send, ThumbsUp, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { fetcher } from "@/services/api";

export default function NewsPage() {
  const { data } = useQuery({ queryKey: ["news"], queryFn: () => fetcher<{ data: NewsItem[] }>("/news") });
  const [createdItems, setCreatedItems] = useState<NewsItem[]>([]);
  const [overrides, setOverrides] = useState<Record<string, NewsItem>>({});
  const [showComposer, setShowComposer] = useState(false);
  const [draft, setDraft] = useState({ title: "", excerpt: "" });

  const items = useMemo(() => [...createdItems, ...(data?.data ?? []).map((item) => overrides[item.id] ?? item)], [createdItems, data?.data, overrides]);
  const hero = items[0];

  const updateItem = (id: string, updater: (item: NewsItem) => NewsItem) => {
    const current = items.find((item) => item.id === id);
    if (!current) return;
    const next = updater(current);
    if (createdItems.some((item) => item.id === id)) {
      setCreatedItems((existing) => existing.map((item) => item.id === id ? next : item));
    } else {
      setOverrides((existing) => ({ ...existing, [id]: next }));
    }
  };

  const createNews = () => {
    if (!draft.title.trim() || !draft.excerpt.trim()) return;
    setCreatedItems((current) => [{
      id: `local-news-${Date.now()}`,
      title: draft.title.trim(),
      category: "Announcement",
      excerpt: draft.excerpt.trim(),
      body: draft.excerpt.trim(),
      image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
      author: "Redoine El Fakir",
      pinned: true,
      likes: 0,
      comments: 0,
      publishedAt: new Date().toISOString().slice(0, 10)
    }, ...current]);
    setDraft({ title: "", excerpt: "" });
    setShowComposer(false);
  };

  const NewsActions = ({ item }: { item: NewsItem }) => (
    <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
      <button className="inline-flex items-center gap-1 rounded-lg px-2 py-1 transition hover:bg-muted hover:text-ink" onClick={() => updateItem(item.id, (current) => ({ ...current, likes: current.likes + 1 }))}><ThumbsUp className="size-4" />{item.likes}</button>
      <button className="inline-flex items-center gap-1 rounded-lg px-2 py-1 transition hover:bg-muted hover:text-ink" onClick={() => updateItem(item.id, (current) => ({ ...current, comments: current.comments + 1 }))}><MessageCircle className="size-4" />{item.comments}</button>
      <button className="inline-flex items-center gap-1 rounded-lg px-2 py-1 transition hover:bg-muted hover:text-ink" onClick={() => updateItem(item.id, (current) => ({ ...current, pinned: !current.pinned }))}><Pin className="size-4" />{item.pinned ? "Unpin" : "Pin"}</button>
    </div>
  );

  return (
    <PageShell eyebrow="Internal communication" title="Newsroom" description="Publish announcements, operational updates, and culture stories in a polished employee-facing editorial hub." actions={<Button onClick={() => setShowComposer((value) => !value)}><Plus className="size-4" />Create news</Button>}>
      {showComposer ? (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-ink">Create news</h2><p className="mt-1 text-sm text-muted-foreground">Publishes a local preview announcement.</p></div><Button variant="ghost" onClick={() => setShowComposer(false)}><X className="size-4" />Close</Button></div>
          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_1.4fr_auto]"><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Short excerpt" value={draft.excerpt} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} /><Button onClick={createNews}><Send className="size-4" />Publish</Button></div>
        </Card>
      ) : null}
      {hero ? (
        <Card className="grid overflow-hidden p-0 lg:grid-cols-[1.1fr_.9fr]">
          <img src={hero.image} alt="" className="h-72 w-full object-cover lg:h-full" />
          <div className="p-7">
            <div className="flex items-center gap-2"><Badge tone="gold">Featured</Badge>{hero.pinned ? <Pin className="size-4 text-gold" /> : null}</div>
            <h2 className="mt-5 text-3xl font-semibold leading-tight text-ink">{hero.title}</h2>
            <p className="mt-4 leading-7 text-muted-foreground">{hero.excerpt}</p>
            <NewsActions item={hero} />
          </div>
        </Card>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-3">
        {items.slice(1).map((item) => (
          <Card key={item.id} className="overflow-hidden p-0">
            <img src={item.image} alt="" className="h-48 w-full object-cover" />
            <div className="p-5">
              <Badge tone={item.pinned ? "gold" : "slate"}>{item.category}</Badge>
              <h2 className="mt-4 text-lg font-semibold leading-snug text-ink">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.excerpt}</p>
              <NewsActions item={item} />
            </div>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}


