import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, FileText, Printer } from "lucide-react";

export default function SuratPreview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [surat, setSurat] = useState<any>(null);
  const [penduduk, setPenduduk] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSurat();
  }, [id]);

  const fetchSurat = async () => {
    try {
      const { data: suratData, error: suratError } = await supabase
        .from("surat")
        .select("*")
        .eq("id", id)
        .single();

      if (suratError) throw suratError;

      const { data: pendudukData, error: pendudukError } = await supabase
        .from("penduduk")
        .select("*")
        .eq("id", suratData.penduduk_id)
        .single();

      if (pendudukError) throw pendudukError;

      setSurat(suratData);
      setPenduduk(pendudukData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      navigate("/surat");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center">Memuat data surat...</div>
      </div>
    );
  }

  if (!surat || !penduduk) {
    return null;
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="print:hidden mb-6 flex gap-3">
        <Button variant="outline" onClick={() => navigate("/surat")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali ke Menu
        </Button>
        <Button onClick={handlePrint} className="ml-auto">
          <Printer className="mr-2 h-4 w-4" />
          Cetak Surat
        </Button>
      </div>

      <Card className="shadow-elevated print:shadow-none">
        <CardContent className="p-12 print:p-8">
          {/* Header Surat */}
          <div className="text-center mb-8 border-b-2 border-foreground pb-4">
            <div className="flex items-center justify-center gap-4 mb-2">
              <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center print:bg-gray-100">
                <FileText className="h-10 w-10 text-primary print:text-gray-700" />
              </div>
              <div>
                <h1 className="text-xl font-bold uppercase">Pemerintah Desa Kedungwringin</h1>
                <p className="text-sm">Kecamatan [Nama Kecamatan] - Kabupaten [Nama Kabupaten]</p>
                <p className="text-xs">Jl. [Alamat Kantor Desa] - Kode Pos [Kode Pos]</p>
              </div>
            </div>
          </div>

          {/* Nomor Surat */}
          <div className="text-center mb-6">
            <p className="text-sm">Nomor: {surat.nomor_surat}</p>
          </div>

          {/* Judul Surat */}
          <div className="text-center mb-8">
            <h2 className="text-lg font-bold uppercase underline">
              {surat.jenis_surat === "SKTM" && "Surat Keterangan Tidak Mampu"}
              {surat.jenis_surat === "Domisili" && "Surat Keterangan Domisili"}
              {surat.jenis_surat === "Usaha" && "Surat Keterangan Usaha"}
              {surat.jenis_surat === "SKCK" && "Surat Pengantar SKCK"}
              {surat.jenis_surat.startsWith("N") && `Surat Pengantar Nikah ${surat.jenis_surat}`}
            </h2>
          </div>

          {/* Isi Surat */}
          <div className="space-y-4 mb-8 text-justify leading-relaxed">
            <p className="indent-8">
              Yang bertanda tangan di bawah ini {surat.pejabat_ttd}, menerangkan bahwa:
            </p>

            <div className="ml-8 space-y-2">
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Nama</span>
                <span>:</span>
                <span className="font-medium uppercase">{penduduk.nama}</span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>NIK</span>
                <span>:</span>
                <span className="font-medium">{penduduk.nik}</span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Tempat, Tgl Lahir</span>
                <span>:</span>
                <span className="font-medium">
                  {penduduk.tempat_lahir}, {formatDate(penduduk.tanggal_lahir)}
                </span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Jenis Kelamin</span>
                <span>:</span>
                <span className="font-medium">{penduduk.jenis_kelamin}</span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Agama</span>
                <span>:</span>
                <span className="font-medium">{penduduk.agama}</span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Pekerjaan</span>
                <span>:</span>
                <span className="font-medium">{penduduk.pekerjaan || "-"}</span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Status Perkawinan</span>
                <span>:</span>
                <span className="font-medium">{penduduk.status_kawin}</span>
              </div>
              <div className="grid grid-cols-[120px_20px_1fr] gap-2">
                <span>Alamat</span>
                <span>:</span>
                <span className="font-medium">
                  {penduduk.alamat}, RT {penduduk.rt}/RW {penduduk.rw}, Dusun {penduduk.dusun}, Desa
                  Kedungwringin
                </span>
              </div>
            </div>

            <p className="indent-8">
              Adalah benar penduduk Desa Kedungwringin dan surat keterangan ini dibuat untuk
              keperluan:
            </p>

            <p className="ml-8 font-medium italic">{surat.keperluan}</p>

            <p className="indent-8">
              Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan
              sebagaimana mestinya.
            </p>
          </div>

          {/* TTD */}
          <div className="flex justify-end mt-12">
            <div className="text-center" style={{ minWidth: "200px" }}>
              <p>Kedungwringin, {formatDate(surat.tanggal_surat)}</p>
              <p className="font-medium mt-1">{surat.pejabat_ttd}</p>
              <div className="h-20"></div>
              <p className="font-medium border-t border-foreground inline-block px-8">
                ( {surat.pejabat_ttd} )
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
