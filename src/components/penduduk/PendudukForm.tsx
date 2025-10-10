import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { PendudukData } from "@/pages/Penduduk";

interface PendudukFormProps {
  isOpen: boolean;
  onClose: () => void;
  editData: PendudukData | null;
}

export function PendudukForm({ isOpen, onClose, editData }: PendudukFormProps) {
  const [formData, setFormData] = useState<PendudukData>({
    nik: "",
    no_kk: "",
    nama: "",
    jenis_kelamin: "Laki-laki",
    tempat_lahir: "",
    tanggal_lahir: "",
    agama: "Islam",
    pendidikan: "",
    pekerjaan: "",
    status_kawin: "Belum Kawin",
    alamat: "",
    rt: "",
    rw: "",
    dusun: "",
    status: "Aktif",
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (editData) {
      setFormData(editData);
    }
  }, [editData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editData?.id) {
        const { error } = await supabase
          .from("penduduk")
          .update(formData)
          .eq("id", editData.id);
        if (error) throw error;
        toast({ title: "Berhasil", description: "Data penduduk berhasil diperbarui" });
      } else {
        const { error } = await supabase.from("penduduk").insert(formData);
        if (error) throw error;
        toast({ title: "Berhasil", description: "Data penduduk berhasil ditambahkan" });
      }
      onClose();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editData ? "Edit Data Penduduk" : "Tambah Data Penduduk"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>NIK *</Label>
              <Input value={formData.nik} onChange={(e) => setFormData({ ...formData, nik: e.target.value })} required maxLength={16} />
            </div>
            <div className="space-y-2">
              <Label>No. KK *</Label>
              <Input value={formData.no_kk} onChange={(e) => setFormData({ ...formData, no_kk: e.target.value })} required maxLength={16} />
            </div>
            <div className="space-y-2 col-span-2">
              <Label>Nama Lengkap *</Label>
              <Input value={formData.nama} onChange={(e) => setFormData({ ...formData, nama: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Jenis Kelamin *</Label>
              <Select value={formData.jenis_kelamin} onValueChange={(v: any) => setFormData({ ...formData, jenis_kelamin: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                  <SelectItem value="Perempuan">Perempuan</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tempat Lahir *</Label>
              <Input value={formData.tempat_lahir} onChange={(e) => setFormData({ ...formData, tempat_lahir: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Tanggal Lahir *</Label>
              <Input type="date" value={formData.tanggal_lahir} onChange={(e) => setFormData({ ...formData, tanggal_lahir: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Agama *</Label>
              <Select value={formData.agama} onValueChange={(v: any) => setFormData({ ...formData, agama: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            
            {/* Alamat Section */}
            <div className="space-y-2 col-span-2">
              <Label>Alamat *</Label>
              <Input value={formData.alamat} onChange={(e) => setFormData({ ...formData, alamat: e.target.value })} placeholder="Jalan, No. Rumah, dll" required />
            </div>
            <div className="space-y-2">
              <Label>RT *</Label>
              <Input value={formData.rt} onChange={(e) => setFormData({ ...formData, rt: e.target.value })} placeholder="001" required maxLength={3} />
            </div>
            <div className="space-y-2">
              <Label>RW *</Label>
              <Input value={formData.rw} onChange={(e) => setFormData({ ...formData, rw: e.target.value })} placeholder="001" required maxLength={3} />
            </div>
            <div className="space-y-2 col-span-2">
              <Label>Dusun *</Label>
              <Input value={formData.dusun} onChange={(e) => setFormData({ ...formData, dusun: e.target.value })} required />
            </div>

            {/* Additional Info */}
            <div className="space-y-2">
              <Label>Pendidikan</Label>
              <Input value={formData.pendidikan} onChange={(e) => setFormData({ ...formData, pendidikan: e.target.value })} placeholder="SD/SMP/SMA/S1/dll" />
            </div>
            <div className="space-y-2">
              <Label>Pekerjaan</Label>
              <Input value={formData.pekerjaan} onChange={(e) => setFormData({ ...formData, pekerjaan: e.target.value })} placeholder="Petani/Wiraswasta/dll" />
            </div>
            <div className="space-y-2">
              <Label>Status Perkawinan *</Label>
              <Select value={formData.status_kawin} onValueChange={(v: any) => setFormData({ ...formData, status_kawin: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Belum Kawin">Belum Kawin</SelectItem>
                  <SelectItem value="Kawin">Kawin</SelectItem>
                  <SelectItem value="Cerai Hidup">Cerai Hidup</SelectItem>
                  <SelectItem value="Cerai Mati">Cerai Mati</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status *</Label>
              <Select value={formData.status} onValueChange={(v: any) => setFormData({ ...formData, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Aktif">Aktif</SelectItem>
                  <SelectItem value="Tidak Aktif">Tidak Aktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button type="submit" disabled={loading} className="w-full">{loading ? "Menyimpan..." : "Simpan"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
