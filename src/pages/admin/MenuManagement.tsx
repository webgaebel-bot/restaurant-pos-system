import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatPKR } from "@/lib/format";

export default function MenuManagement() {
  const queryClient = useQueryClient();
  const [catName, setCatName] = useState("");
  const [editItem, setEditItem] = useState<any>(null);
  const [itemForm, setItemForm] = useState({ name: "", price: "", category_id: "", is_available: true });
  const [showItemDialog, setShowItemDialog] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: menuItems } = useQuery({
    queryKey: ["menu-items-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("menu_items").select("*, categories(name)").order("name");
      if (error) throw error;
      return data;
    },
  });

  const addCategory = useMutation({
    mutationFn: async () => {
      if (!catName.trim()) throw new Error("Name required");
      const { error } = await supabase.from("categories").insert({ name: catName.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setCatName("");
      toast.success("Category added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveItem = useMutation({
    mutationFn: async () => {
      if (!itemForm.name.trim() || !itemForm.price) throw new Error("Name and price required");
      const payload = {
        name: itemForm.name.trim(),
        price: Number(itemForm.price),
        category_id: itemForm.category_id || null,
        is_available: itemForm.is_available,
      };
      if (editItem) {
        const { error } = await supabase.from("menu_items").update(payload).eq("id", editItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("menu_items").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu-items-admin"] });
      setShowItemDialog(false);
      setEditItem(null);
      setItemForm({ name: "", price: "", category_id: "", is_available: true });
      toast.success(editItem ? "Item updated" : "Item added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("menu_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu-items-admin"] });
      toast.success("Item deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEditDialog = (item: any) => {
    setEditItem(item);
    setItemForm({
      name: item.name,
      price: String(item.price),
      category_id: item.category_id || "",
      is_available: item.is_available,
    });
    setShowItemDialog(true);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-bold">Menu Management</h1>

      {/* Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New category name"
              className="max-w-xs"
            />
            <Button onClick={() => addCategory.mutate()} size="sm">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories?.map((c) => (
              <div key={c.id} className="flex items-center gap-1 bg-muted px-3 py-1 rounded-full text-sm">
                {c.name}
                <button onClick={() => deleteCategory.mutate(c.id)} className="text-destructive hover:text-destructive/80 ml-1">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Menu Items */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Menu Items</CardTitle>
          <Dialog open={showItemDialog} onOpenChange={(open) => { setShowItemDialog(open); if (!open) { setEditItem(null); setItemForm({ name: "", price: "", category_id: "", is_available: true }); } }}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Item</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editItem ? "Edit Item" : "Add Menu Item"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div>
                  <Label>Name</Label>
                  <Input value={itemForm.name} onChange={(e) => setItemForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <Label>Price (PKR)</Label>
                  <Input type="number" value={itemForm.price} onChange={(e) => setItemForm((f) => ({ ...f, price: e.target.value }))} />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={itemForm.category_id} onValueChange={(v) => setItemForm((f) => ({ ...f, category_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {categories?.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={itemForm.is_available} onCheckedChange={(v) => setItemForm((f) => ({ ...f, is_available: v }))} />
                  <Label>Available</Label>
                </div>
                <Button onClick={() => saveItem.mutate()} className="w-full">
                  {editItem ? "Update" : "Add"} Item
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {menuItems?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-muted-foreground">{(item as any).categories?.name ?? "—"}</TableCell>
                  <TableCell>{formatPKR(Number(item.price))}</TableCell>
                  <TableCell>{item.is_available ? "✅" : "❌"}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(item)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteItem.mutate(item.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
