import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import type { PendudukData } from "@/pages/Penduduk";

interface PendudukTableProps {
  data: PendudukData[];
  onEdit: (data: PendudukData) => void;
  onDelete: (id: string) => void;
}

export function PendudukTable({ data, onEdit, onDelete }: PendudukTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NIK</TableHead>
          <TableHead>Nama</TableHead>
          <TableHead>Jenis Kelamin</TableHead>
          <TableHead>Alamat</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="font-mono">{item.nik}</TableCell>
            <TableCell className="font-medium">{item.nama}</TableCell>
            <TableCell>{item.jenis_kelamin}</TableCell>
            <TableCell>{item.alamat}</TableCell>
            <TableCell><span className={`px-2 py-1 rounded text-xs ${item.status === 'Aktif' ? 'bg-secondary/10 text-secondary' : 'bg-muted text-muted-foreground'}`}>{item.status}</span></TableCell>
            <TableCell className="text-right space-x-2">
              <Button variant="ghost" size="sm" onClick={() => onEdit(item)}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="sm" onClick={() => onDelete(item.id!)}><Trash2 className="h-4 w-4" /></Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
