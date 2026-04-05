import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, Clock, Users, Plus, Trash2, Phone, User } from "lucide-react";
import { format, isSameDay } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export default function Reservations() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newReservation, setNewReservation] = useState({
    table_id: "",
    customer_name: "",
    customer_phone: "",
    party_size: "2",
    reservation_time: "19:00",
    notes: "",
  });

  useRealtimeSubscription("reservations", ["reservations"]);
  useRealtimeSubscription("restaurant_tables", ["reservation-tables"]);

  const { data: tables } = useQuery({
    queryKey: ["reservation-tables"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: reservations } = useQuery({
    queryKey: ["reservations", format(selectedDate, "yyyy-MM-dd")],
    queryFn: async () => {
      const startDate = format(selectedDate, "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("reservations")
        .select("*, restaurant_tables(name)")
        .eq("reservation_date", startDate)
        .order("reservation_time");
      if (error) throw error;
      return data;
    },
  });

  const addReservation = useMutation({
    mutationFn: async () => {
      if (!newReservation.customer_name.trim() || !newReservation.table_id) {
        throw new Error("Customer name and table are required");
      }

      const { error } = await supabase.from("reservations").insert({
        table_id: newReservation.table_id,
        customer_name: newReservation.customer_name.trim(),
        customer_phone: newReservation.customer_phone.trim() || null,
        party_size: Number(newReservation.party_size) || 2,
        reservation_date: format(selectedDate, "yyyy-MM-dd"),
        reservation_time: newReservation.reservation_time,
        notes: newReservation.notes.trim() || null,
        created_by: user?.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      setShowAddDialog(false);
      setNewReservation({
        table_id: "",
        customer_name: "",
        customer_phone: "",
        party_size: "2",
        reservation_time: "19:00",
        notes: "",
      });
      toast.success("Reservation added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelReservation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      toast.success("Reservation cancelled");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <Badge className="bg-green-100 text-green-700">Confirmed</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelled</Badge>;
      case "completed":
        return <Badge className="bg-blue-100 text-blue-700">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const timeSlots = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, "0");
    return [`${hour}:00`, `${hour}:30`];
  }).flat();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold">Reservations</h1>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Reservation
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Reservation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Customer Name</Label>
                <Input
                  value={newReservation.customer_name}
                  onChange={(e) => setNewReservation(r => ({ ...r, customer_name: e.target.value }))}
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  value={newReservation.customer_phone}
                  onChange={(e) => setNewReservation(r => ({ ...r, customer_phone: e.target.value }))}
                  placeholder="+92 300 1234567"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Party Size</Label>
                  <Input
                    type="number"
                    min={1}
                    value={newReservation.party_size}
                    onChange={(e) => setNewReservation(r => ({ ...r, party_size: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Select
                    value={newReservation.reservation_time}
                    onValueChange={(v) => setNewReservation(r => ({ ...r, reservation_time: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timeSlots.map(time => (
                        <SelectItem key={time} value={time}>{time}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Table</Label>
                <Select
                  value={newReservation.table_id}
                  onValueChange={(v) => setNewReservation(r => ({ ...r, table_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select table" />
                  </SelectTrigger>
                  <SelectContent>
                    {tables?.map(table => (
                      <SelectItem key={table.id} value={table.id}>
                        {table.name} ({table.capacity} seats)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input
                  value={newReservation.notes}
                  onChange={(e) => setNewReservation(r => ({ ...r, notes: e.target.value }))}
                  placeholder="Special requests, occasion, etc."
                />
              </div>
              <Button 
                onClick={() => addReservation.mutate()} 
                disabled={addReservation.isPending}
                className="w-full"
              >
                Add Reservation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Select Date</CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              className="rounded-md border"
            />
          </CardContent>
        </Card>

        {/* Reservations List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">
              Reservations for {format(selectedDate, "MMMM d, yyyy")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reservations?.filter(r => r.status !== "cancelled").map((reservation) => (
                <div
                  key={reservation.id}
                  className="flex items-center justify-between p-4 bg-muted/50 rounded-lg"
                >
                  <div className="flex items-start gap-4">
                    <div className="bg-primary/10 p-2 rounded-lg">
                      <Clock className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{reservation.reservation_time}</span>
                        {getStatusBadge(reservation.status)}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">{reservation.customer_name}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {reservation.party_size} people
                        </span>
                        <span>•</span>
                        <span>{(reservation as any).restaurant_tables?.name}</span>
                        {reservation.customer_phone && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {reservation.customer_phone}
                            </span>
                          </>
                        )}
                      </div>
                      {reservation.notes && (
                        <p className="text-sm text-primary mt-1 italic">{reservation.notes}</p>
                      )}
                    </div>
                  </div>
                  {reservation.status === "confirmed" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => cancelReservation.mutate(reservation.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
              {(!reservations || reservations.filter(r => r.status !== "cancelled").length === 0) && (
                <p className="text-center text-muted-foreground py-8">
                  No reservations for this date
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
