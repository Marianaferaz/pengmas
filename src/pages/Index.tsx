import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Building2, FileText, CheckCircle2 } from "lucide-react";

const JENIS_SURAT = [
  { id: "SKTM", nama: "Surat Keterangan Tidak Mampu" },
  { id: "Domisili", nama: "Surat Keterangan Domisili" },
  { id: "Usaha", nama: "Surat Keterangan Usaha" },
  { id: "SKCK", nama: "Surat Pengantar SKCK" },
  { id: "N1", nama: "Surat Pengantar Nikah N1" },
  { id: "N2", nama: "Surat Pengantar Nikah N2" },
  { id: "N3", nama: "Surat Pengantar Nikah N3" },
  { id: "N4", nama: "Surat Pengantar Nikah N4" },
  { id: "N5", nama: "Surat Pengantar Nikah N5" },
];

const PEJABAT = [
  "Kepala Desa Kedungwringin",
  "Sekretaris Desa",
  "Kaur Pemerintahan",
  "Kepala Dusun I",
  "Kepala Dusun II",
  "Kepala Dusun III",
];

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pendudukList, setPendudukList] = useState<any[]>([]);
  const [selectedPendudukId, setSelectedPendudukId] = useState("");
  const [selectedPenduduk, setSelectedPenduduk] = useState<any>(null);
  const [jenisSurat, setJenisSurat] = useState("");
  const [keperluan, setKeperluan] = useState("");
  const [pejabatTtd, setPejabatTtd] = useState("");

  useEffect(() => {
    fetchPenduduk();
  }, []);

  const fetchPenduduk = async () => {
    const { data, error } = await supabase
      .from("penduduk")
      .select("*")
      .eq("status", "Aktif")
      .order("nama", { ascending: true });

    if (!error && data) {
      setPendudukList(data);
    }
  };

  const handleSelectPenduduk = (pendudukId: string) => {
    setSelectedPendudukId(pendudukId);
    const penduduk = pendudukList.find((p) => p.id === pendudukId);
    setSelectedPenduduk(penduduk);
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

    if (!jenisSurat) {
      toast({
        title: "Error",
        description: "Silakan pilih jenis surat",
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
        .insert([
          {
            jenis_surat: jenisSurat as any,
            nomor_surat: nomorData,
            penduduk_id: selectedPenduduk.id,
            keperluan: keperluan,
            pejabat_ttd: pejabatTtd,
          },
        ])
        .select()
        .single();

      if (suratError) throw suratError;

      setSubmitted(true);
      toast({
        title: "Berhasil",
        description: "Permohonan surat berhasil diajukan",
      });

      // Reset form
      setTimeout(() => {
        setSelectedPendudukId("");
        setSelectedPenduduk(null);
        setJenisSurat("");
        setKeperluan("");
        setPejabatTtd("");
        setSubmitted(false);
      }, 3000);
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

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-primary flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-elevated text-center">
          <CardContent className="pt-12 pb-12">
            <div className="mx-auto h-20 w-20 rounded-full bg-green-500/10 flex items-center justify-center mb-6">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Berhasil Diajukan!</h2>
            <p className="text-muted-foreground mb-6">
              Permohonan surat Anda telah diterima dan akan segera diproses oleh petugas desa.
            </p>
            <p className="text-sm text-muted-foreground">
              Anda akan diarahkan kembali ke form...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-primary">
      {/* Header */}
      <div className="bg-primary text-primary-foreground shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
                <Building2 className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Desa Kedungwringin</h1>
                <p className="text-sm opacity-90">Sistem Pelayanan Surat Online</p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => navigate("/admin")}>
              Admin Login
            </Button>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="container mx-auto py-8 px-4 max-w-3xl">
        <Card className="shadow-elevated">
          <CardHeader className="bg-gradient-soft border-b">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl">Form Pengajuan Surat</CardTitle>
                <CardDescription>
                  Isi formulir di bawah ini untuk mengajukan permohonan surat
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="jenisSurat">Jenis Surat *</Label>
                <Select value={jenisSurat} onValueChange={setJenisSurat} required>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Pilih jenis surat" />
                  </SelectTrigger>
                  <SelectContent>
                    {JENIS_SURAT.map((surat) => (
                      <SelectItem key={surat.id} value={surat.id}>
                        {surat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="penduduk">NIK / Nama Penduduk *</Label>
                <Select
                  value={selectedPendudukId}
                  onValueChange={handleSelectPenduduk}
                  required
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Pilih penduduk" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {pendudukList.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{p.nama}</span>
                          <span className="text-xs text-muted-foreground">
                            NIK: {p.nik}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                          {new Date(selectedPenduduk.tanggal_lahir).toLocaleDateString(
                            "id-ID",
                            {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            }
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Jenis Kelamin</div>
                        <div className="font-medium">
                          {selectedPenduduk.jenis_kelamin === "Laki-laki"
                            ? "Laki-laki"
                            : "Perempuan"}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Agama</div>
                        <div className="font-medium">{selectedPenduduk.agama}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Pekerjaan</div>
                        <div className="font-medium">
                          {selectedPenduduk.pekerjaan || "-"}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-muted-foreground">Alamat</div>
                        <div className="font-medium">
                          {selectedPenduduk.alamat}, RT {selectedPenduduk.rt}/RW{" "}
                          {selectedPenduduk.rw}, Dusun {selectedPenduduk.dusun}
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

              <Button type="submit" disabled={loading} className="w-full h-12 text-base">
                {loading ? "Memproses..." : "Ajukan Permohonan Surat"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;
