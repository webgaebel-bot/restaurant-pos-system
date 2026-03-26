import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export default function AdminSettings() {
  const queryClient = useQueryClient();

  // Settings
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("*");
      if (error) throw error;
      return Object.fromEntries((data || []).map((s) => [s.key, s.value]));
    },
  });

  const [restaurantName, setRestaurantName] = useState("");
  const [taxPercent, setTaxPercent] = useState("");

  useEffect(() => {
    if (settings) {
      setRestaurantName(settings.restaurant_name ?? "");
      setTaxPercent(settings.tax_percent ?? "17");
    }
  }, [settings]);

  const updateSettings = useMutation({
    mutationFn: async () => {
      await supabase.from("settings").update({ value: restaurantName }).eq("key", "restaurant_name");
      await supabase.from("settings").update({ value: taxPercent }).eq("key", "tax_percent");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Tables management
  const { data: tables } = useQuery({
    queryKey: ["tables"],
    queryFn: async () => {
      const { data, error } = await supabase.from("restaurant_tables").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const [newTable, setNewTable] = useState({ name: "", capacity: "4" });

  const addTable = useMutation({
    mutationFn: async () => {
      if (!newTable.name.trim()) throw new Error("Table name required");
      const { error } = await supabase.from("restaurant_tables").insert({
        name: newTable.name.trim(),
        capacity: Number(newTable.capacity) || 4,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      setNewTable({ name: "", capacity: "4" });
      toast.success("Table added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteTable = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("restaurant_tables").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      toast.success("Table deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-display font-bold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Restaurant Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Restaurant Name</Label>
            <Input value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} />
          </div>
          <div>
            <Label>Tax Percentage (%)</Label>
            <Input type="number" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} />
          </div>
          <Button onClick={() => updateSettings.mutate()}>Save Settings</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Table Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Input
              value={newTable.name}
              onChange={(e) => setNewTable((t) => ({ ...t, name: e.target.value }))}
              placeholder="Table name (e.g., Table 1)"
              className="flex-1"
            />
            <Input
              type="number"
              value={newTable.capacity}
              onChange={(e) => setNewTable((t) => ({ ...t, capacity: e.target.value }))}
              placeholder="Seats"
              className="w-20"
            />
            <Button onClick={() => addTable.mutate()} size="sm">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>

          <div className="space-y-2">
            {tables?.map((t) => (
              <div key={t.id} className="flex items-center justify-between bg-muted/50 rounded-md px-3 py-2">
                <span className="text-sm font-medium">{t.name} <span className="text-muted-foreground">({t.capacity} seats)</span></span>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteTable.mutate(t.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
            {(!tables || tables.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-4">No tables added yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
