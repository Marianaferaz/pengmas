import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { PendudukData } from "@/pages/Penduduk";
import { format } from "date-fns";
import { id } from "date-fns/locale";

interface PendudukDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  data: PendudukData | null;
}

export function PendudukDetailDialog({ isOpen, onClose, data }: PendudukDetailDialogProps) {
  if (!data) return null;

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd MMMM yyyy", { locale: id });
    } catch {
      return dateString;
    }
  };

  const DetailRow = ({ label, value }: { label: string; value: string | number }) => (
    <div className="grid grid-cols-3 gap-4 py-3">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="col-span-2 text-foreground">{value}</dd>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Detail Penduduk</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Header Info */}
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-xl font-bold text-foreground">{data.nama}</h3>
              <p className="text-sm text-muted-foreground">NIK: {data.nik}</p>
            </div>
            <Badge variant={data.status === "Aktif" ? "default" : "secondary"}>
              {data.status}
            </Badge>
          </div>

          <Separator />

          {/* Data Pribadi */}
          <div>
            <h4 className="text-lg font-semibold mb-4 text-foreground">Data Pribadi</h4>
            <dl className="divide-y divide-border">
              <DetailRow label="NIK" value={data.nik} />
              <DetailRow label="No. KK" value={data.no_kk} />
              <DetailRow label="Nama Lengkap" value={data.nama} />
              <DetailRow label="Jenis Kelamin" value={data.jenis_kelamin} />
              <DetailRow label="Tempat Lahir" value={data.tempat_lahir} />
              <DetailRow label="Tanggal Lahir" value={formatDate(data.tanggal_lahir)} />
              <DetailRow label="Agama" value={data.agama} />
              <DetailRow label="Status Kawin" value={data.status_kawin} />
            </dl>
          </div>

          <Separator />

          {/* Pendidikan & Pekerjaan */}
          <div>
            <h4 className="text-lg font-semibold mb-4 text-foreground">Pendidikan & Pekerjaan</h4>
            <dl className="divide-y divide-border">
              <DetailRow label="Pendidikan" value={data.pendidikan || "-"} />
              <DetailRow label="Pekerjaan" value={data.pekerjaan || "-"} />
            </dl>
          </div>

          <Separator />

          {/* Alamat */}
          <div>
            <h4 className="text-lg font-semibold mb-4 text-foreground">Alamat</h4>
            <dl className="divide-y divide-border">
              <DetailRow label="Alamat" value={data.alamat} />
              <DetailRow label="RT" value={data.rt} />
              <DetailRow label="RW" value={data.rw} />
              <DetailRow label="Dusun" value={data.dusun} />
            </dl>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
