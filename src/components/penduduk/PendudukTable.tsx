import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Eye } from "lucide-react";
import type { PendudukData } from "@/pages/Penduduk";
import { format } from "date-fns";
import { id } from "date-fns/locale";

interface PendudukTableProps {
  data: PendudukData[];
  onEdit: (data: PendudukData) => void;
  onDelete: (id: string) => void;
  onViewDetail: (data: PendudukData) => void;
}

export function PendudukTable({ data, onEdit, onDelete, onViewDetail }: PendudukTableProps) {
  const formatTTL = (tempat: string, tanggal: string) => {
    try {
      const formattedDate = format(new Date(tanggal), "dd/MM/yyyy");
      return `${tempat}, ${formattedDate}`;
    } catch {
      return `${tempat}, ${tanggal}`;
    }
  };

  const formatAlamat = (item: PendudukData) => {
    return `${item.alamat}, RT ${item.rt}/RW ${item.rw}, ${item.dusun}`;
  };

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[140px]">NIK</TableHead>
            <TableHead className="min-w-[180px]">Nama</TableHead>
            <TableHead className="min-w-[200px]">TTL</TableHead>
            <TableHead className="w-[100px]">Jenis Kelamin</TableHead>
            <TableHead className="min-w-[300px]">Alamat Lengkap</TableHead>
            <TableHead className="w-[80px]">Status</TableHead>
            <TableHead className="text-right w-[160px]">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                Tidak ada data penduduk
              </TableCell>
            </TableRow>
          ) : (
            data.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-mono text-sm">{item.nik}</TableCell>
                <TableCell className="font-medium">{item.nama}</TableCell>
                <TableCell className="text-sm">
                  {formatTTL(item.tempat_lahir, item.tanggal_lahir)}
                </TableCell>
                <TableCell className="text-sm">{item.jenis_kelamin}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatAlamat(item)}
                </TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    item.status === 'Aktif' 
                      ? 'bg-secondary/10 text-secondary' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {item.status}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => onViewDetail(item)}
                      title="Lihat Detail"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => onEdit(item)}
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => onDelete(item.id!)}
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
