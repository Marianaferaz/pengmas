import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, FileText } from "lucide-react";

const JENIS_SURAT = {
  SKTM: "Surat Keterangan Tidak Mampu",
  Domisili: "Surat Keterangan Domisili",
  Usaha: "Surat Keterangan Usaha",
  SKCK: "Surat Pengantar SKCK",
  N1: "Surat Pengantar Nikah N1",
  N2: "Surat Pengantar Nikah N2",
  N3: "Surat Pengantar Nikah N3",
  N4: "Surat Pengantar Nikah N4",
  N5: "Surat Pengantar Nikah N5",
};

const PEJABAT = [
  "Kepala Desa Kedungwringin",
  "Sekretaris Desa",
  "Kaur Pemerintahan",
  "Kepala Dusun I",
  "Kepala Dusun II",
  "Kepala Dusun III",
];

export default function SuratForm() {
  const { jenisSurat } = useParams<{ jenisSurat: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [searchNik, setSearchNik] = useState("");
  const [pendudukList, setPendudukList] = useState<any[]>([]);
  const [selectedPenduduk, setSelectedPenduduk] = useState<any>(null);
  const [keperluan, setKeperluan] = useState("");
  const [pejabatTtd, setPejabatTtd] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/auth");
    }
  }, [user, navigate]);

  useEffect(() => {
    if (searchNik.length >= 3) {
      searchPenduduk();
    } else {
      setPendudukList([]);
    }
  }, [searchNik]);

  const searchPenduduk = async () => {
    const { data, error } = await supabase
      .from("penduduk")
      .select("*")
      .or(`nik.ilike.%${searchNik}%,nama.ilike.%${searchNik}%`)
      .eq("status", "Aktif")
      .limit(10);

    if (!error && data) {
      setPendudukList(data);
    }
  };

  const handleSelectPenduduk = (penduduk: any) => {
    setSelectedPenduduk(penduduk);
    setSearchNik(penduduk.nik);
    setPendudukList([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedPenduduk) {
      toast({
        title: "Error",
        description: "Silakan pilih data penduduk terlebih dahulu",
        variant: "destructive",
      });
      return;
    }

    if (!keperluan.trim()) {
      toast({
        title: "Error",
        description: "Keperluan harus diisi",
        variant: "destructive",
      });
      return;
    }

    if (!pejabatTtd) {
      toast({
        title: "Error",
        description: "Silakan pilih pejabat penandatangan",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Get next nomor surat
      const { data: nomorData, error: nomorError } = await supabase
        .rpc("get_next_surat_number", { p_jenis_surat: jenisSurat as any });

      if (nomorError) throw nomorError;

      // Insert surat
      const { data: suratData, error: suratError } = await supabase
        .from("surat")
        .insert([{
          jenis_surat: jenisSurat as any,
          nomor_surat: nomorData,
          penduduk_id: selectedPenduduk.id,
          keperluan: keperluan,
          pejabat_ttd: pejabatTtd,
          created_by: user?.id,
        }])
        .select()
        .single();

      if (suratError) throw suratError;

      toast({
        title: "Berhasil",
        description: "Surat berhasil dibuat",
      });

      navigate(`/surat/preview/${suratData.id}`);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const jenisSuratText = JENIS_SURAT[jenisSurat as keyof typeof JENIS_SURAT] || jenisSurat;

  return (
    <div className="container mx-auto py-8 px-4 max-w-3xl">
      <Button
        variant="ghost"
        onClick={() => navigate("/surat")}
        className="mb-6"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Kembali ke Menu Surat
      </Button>

      <Card className="shadow-elevated">
        <CardHeader className="bg-gradient-soft border-b">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl">Form {jenisSuratText}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="nik">NIK / Nama Penduduk *</Label>
              <div className="relative">
                <Input
                  id="nik"
                  type="text"
                  placeholder="Ketik NIK atau Nama (min. 3 karakter)"
                  value={searchNik}
                  onChange={(e) => setSearchNik(e.target.value)}
                  className="h-11"
                  required
                />
                {pendudukList.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-background border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {pendudukList.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPenduduk(p)}
                        className="w-full text-left px-4 py-3 hover:bg-accent transition-colors border-b last:border-b-0"
                      >
                        <div className="font-medium">{p.nama}</div>
                        <div className="text-sm text-muted-foreground">
                          NIK: {p.nik} • {p.alamat}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {selectedPenduduk && (
              <Card className="bg-accent/50 border-primary/20">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Nama Lengkap</div>
                      <div className="font-medium">{selectedPenduduk.nama}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">NIK</div>
                      <div className="font-medium">{selectedPenduduk.nik}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Tempat, Tanggal Lahir</div>
                      <div className="font-medium">
                        {selectedPenduduk.tempat_lahir},{" "}
                        {new Date(selectedPenduduk.tanggal_lahir).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Jenis Kelamin</div>
                      <div className="font-medium">
                        {selectedPenduduk.jenis_kelamin === "Laki-laki" ? "Laki-laki" : "Perempuan"}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Agama</div>
                      <div className="font-medium">{selectedPenduduk.agama}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Pekerjaan</div>
                      <div className="font-medium">{selectedPenduduk.pekerjaan || "-"}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-muted-foreground">Alamat</div>
                      <div className="font-medium">
                        {selectedPenduduk.alamat}, RT {selectedPenduduk.rt}/RW {selectedPenduduk.rw},{" "}
                        Dusun {selectedPenduduk.dusun}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2">
              <Label htmlFor="keperluan">Keperluan *</Label>
              <Textarea
                id="keperluan"
                placeholder="Tuliskan keperluan pembuatan surat..."
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                className="min-h-[100px]"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pejabat">Pejabat Penandatangan *</Label>
              <Select value={pejabatTtd} onValueChange={setPejabatTtd} required>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Pilih pejabat penandatangan" />
                </SelectTrigger>
                <SelectContent>
                  {PEJABAT.map((pejabat) => (
                    <SelectItem key={pejabat} value={pejabat}>
                      {pejabat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/surat")}
                className="flex-1"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1"
              >
                {loading ? "Memproses..." : "Buat Surat & Preview"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
