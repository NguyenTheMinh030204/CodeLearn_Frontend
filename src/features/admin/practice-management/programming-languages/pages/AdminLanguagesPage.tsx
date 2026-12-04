import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { adminService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { ProgrammingLanguage } from '@/shared/types/judge.types';

export function AdminLanguagesPage() {
  const { showToast } = useToast();
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProgrammingLanguage | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [judge0LanguageId, setJudge0LanguageId] = useState(54);
  const [monacoLanguage, setMonacoLanguage] = useState('');
  const [defaultTemplate, setDefaultTemplate] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      setLanguages(await adminService.getLanguages());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách ngôn ngữ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setName('');
    setJudge0LanguageId(71);
    setMonacoLanguage('python');
    setDefaultTemplate('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (row: ProgrammingLanguage) => {
    setEditing(row);
    setCode(row.code);
    setName(row.name);
    setJudge0LanguageId(row.judge0LanguageId);
    setMonacoLanguage(row.monacoLanguage);
    setDefaultTemplate(row.defaultTemplate);
    setIsActive(row.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !monacoLanguage.trim()) {
      showToast('Vui lòng nhập đầy đủ mã, tên hiển thị và Monaco mode.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveLanguage({
        id: editing?.id,
        code,
        name,
        judge0LanguageId,
        monacoLanguage,
        defaultTemplate,
        isActive,
      });
      showToast(editing ? 'Đã cập nhật ngôn ngữ.' : 'Đã thêm ngôn ngữ mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu ngôn ngữ thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (row: ProgrammingLanguage) => {
    await adminService.toggleLanguageActive(row.id, !row.isActive);
    showToast(`Đã ${!row.isActive ? 'bật' : 'tắt'} ngôn ngữ ${row.name}.`, 'success');
    await loadData();
  };

  const columns: ColumnDef<ProgrammingLanguage>[] = [
    {
      key: 'code',
      header: 'Mã',
      render: (row) => <span className="font-mono text-[13px] font-medium">{row.code}</span>,
    },
    {
      key: 'name',
      header: 'Tên hiển thị',
      render: (row) => <span className="font-medium text-[#0A0A0A]">{row.name}</span>,
    },
    {
      key: 'monaco',
      header: 'Monaco Mode',
      render: (row) => <span className="font-mono text-[13px] text-[#5A5A5C]">{row.monacoLanguage}</span>,
    },
    {
      key: 'judge0',
      header: 'Judge0 ID (Minh họa)',
      render: (row) => <span className="font-mono text-[13px] text-[#5A5A5C]">{row.judge0LanguageId}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => (
        <Badge tone={row.isActive ? 'success' : 'neutral'}>
          {row.isActive ? 'Đang bật' : 'Đang tắt'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => handleToggle(row)}>
            {row.isActive ? 'Tắt' : 'Bật'}
          </Button>
          <Button variant="outline" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(row)}>
            Sửa
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý ngôn ngữ lập trình"
        description="Cấu hình ánh xạ Monaco Editor và mã ngôn ngữ Judge0 (ID hiện tại là dữ liệu minh họa cho chế độ demo)."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Thêm ngôn ngữ
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <Table columns={columns} data={languages} rowKey={(r) => r.id} loading={loading} />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa ngôn ngữ' : 'Thêm ngôn ngữ lập trình'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Mã ngôn ngữ" htmlFor="lang-code" required>
              <Input id="lang-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="python" />
            </FormField>
            <FormField label="Tên hiển thị" htmlFor="lang-name" required>
              <Input id="lang-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Python 3" />
            </FormField>
            <FormField label="Monaco Language Mode" htmlFor="lang-monaco" required>
              <Input id="lang-monaco" value={monacoLanguage} onChange={(e) => setMonacoLanguage(e.target.value)} />
            </FormField>
            <FormField label="Judge0 Language ID (minh họa)" htmlFor="lang-j0">
              <Input
                id="lang-j0"
                type="number"
                value={judge0LanguageId}
                onChange={(e) => setJudge0LanguageId(Number(e.target.value) || 0)}
              />
            </FormField>
          </div>
          <FormField label="Mã nguồn mẫu mặc định" htmlFor="lang-tpl">
            <Textarea
              id="lang-tpl"
              rows={5}
              value={defaultTemplate}
              onChange={(e) => setDefaultTemplate(e.target.value)}
              className="font-mono text-[12px]"
            />
          </FormField>
          <Switch checked={isActive} onChange={setIsActive} label="Cho phép sử dụng trên hệ thống" />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu ngôn ngữ
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
