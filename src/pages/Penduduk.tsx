import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { PendudukForm } from "@/components/penduduk/PendudukForm";
import { PendudukTable } from "@/components/penduduk/PendudukTable";
import { PendudukDetailDialog } from "@/components/penduduk/PendudukDetailDialog";

export interface PendudukData {
  id?: string;
  nik: string;
  no_kk: string;
  nama: string;
  jenis_kelamin: "Laki-laki" | "Perempuan";
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: "Islam" | "Kristen" | "Katolik" | "Hindu" | "Buddha" | "Konghucu";
  pendidikan: string;
  pekerjaan: string;
  status_kawin: "Belum Kawin" | "Kawin" | "Cerai Hidup" | "Cerai Mati";
  alamat: string;
  rt: string;
  rw: string;
  dusun: string;
  status: "Aktif" | "Pindah" | "Meninggal";
}

export default function Penduduk() {
  const [pendudukList, setPendudukList] = useState<PendudukData[]>([]);
  const [filteredList, setFilteredList] = useState<PendudukData[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<PendudukData | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailData, setDetailData] = useState<PendudukData | null>(null);
  const { toast } = useToast();
  const { isAdmin } = useAuth();

  useEffect(() => {
    fetchPenduduk();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredList(pendudukList);
    } else {
      const filtered = pendudukList.filter(
        (p) =>
          p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.nik.includes(searchQuery)
      );
      setFilteredList(filtered);
    }
  }, [searchQuery, pendudukList]);

  const fetchPenduduk = async () => {
    try {
      const { data, error } = await supabase
        .from("penduduk")
        .select("*")
        .order("nama", { ascending: true });

      if (error) throw error;
      setPendudukList(data || []);
      setFilteredList(data || []);
    } catch (error) {
      console.error("Error fetching penduduk:", error);
      toast({
        title: "Error",
        description: "Gagal memuat data penduduk",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (data: PendudukData) => {
    setEditData(data);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data ini?")) return;

    try {
      const { error } = await supabase.from("penduduk").delete().eq("id", id);

      if (error) throw error;

      toast({
        title: "Berhasil",
        description: "Data penduduk berhasil dihapus",
      });
      fetchPenduduk();
    } catch (error) {
      console.error("Error deleting penduduk:", error);
      toast({
        title: "Error",
        description: "Gagal menghapus data penduduk",
        variant: "destructive",
      });
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditData(null);
    fetchPenduduk();
  };

  const handleViewDetail = (data: PendudukData) => {
    setDetailData(data);
    setShowDetail(true);
  };

  const handleDetailClose = () => {
    setShowDetail(false);
    setDetailData(null);
  };

  if (!isAdmin) {
    return (
      <div className="p-8">
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">Akses Terbatas</h2>
          <p className="text-muted-foreground">
            Anda tidak memiliki akses untuk mengelola data penduduk.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Data Penduduk</h1>
          <p className="text-muted-foreground">Kelola data penduduk Desa Kedungwringin</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Tambah Penduduk
        </Button>
      </div>

      <Card className="p-6 shadow-card">
        <div className="flex items-center gap-2 mb-6">
          <Search className="h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan nama atau NIK..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1"
          />
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Memuat data...</p>
          </div>
        ) : (
          <PendudukTable
            data={filteredList}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onViewDetail={handleViewDetail}
          />
        )}
      </Card>

      <PendudukForm
        isOpen={showForm}
        onClose={handleFormClose}
        editData={editData}
      />

      <PendudukDetailDialog
        isOpen={showDetail}
        onClose={handleDetailClose}
        data={detailData}
      />
    </div>
  );
}
