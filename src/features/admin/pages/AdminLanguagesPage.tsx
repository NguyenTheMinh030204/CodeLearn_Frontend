import { useEffect, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { Pencil, Plus } from 'lucide-react';
import { adminService } from '@/services';
import type { Judge0CatalogLanguage } from '@/services/admin-judge.api-service';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { ProgrammingLanguage } from '@/shared/types/judge.types';

export function AdminLanguagesPage() {
  const { showToast } = useToast();
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>([]);
  const [judge0Catalog, setJudge0Catalog] = useState<Judge0CatalogLanguage[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProgrammingLanguage | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [judge0LanguageId, setJudge0LanguageId] = useState(71);
  const [monacoLanguage, setMonacoLanguage] = useState('');
  const [defaultTemplate, setDefaultTemplate] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [selectedCatalogId, setSelectedCatalogId] = useState('custom');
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

  const loadJudge0Catalog = async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const items = await adminService.getJudge0LanguageCatalog();
      setJudge0Catalog(items);
      return items;
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách ngôn ngữ từ Judge0. Bạn vẫn có thể nhập thủ công.'
      );
      return [];
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    void loadJudge0Catalog();
  }, []);

  const applyCatalogSelection = (
    catalogId: string,
    catalogItems: Judge0CatalogLanguage[] = judge0Catalog
  ) => {
    setSelectedCatalogId(catalogId);
    if (catalogId === 'custom') return;
    const item = catalogItems.find((p) => String(p.judge0LanguageId) === catalogId);
    if (!item) return;
    setCode(item.suggestedCode);
    setName(item.name);
    setJudge0LanguageId(item.judge0LanguageId);
    setMonacoLanguage(item.suggestedMonacoLanguage);
    setDefaultTemplate(item.suggestedDefaultTemplate);
  };

  const openCreate = () => {
    setEditing(null);
    setIsActive(true);
    if (judge0Catalog.length > 0) {
      const preferred =
        judge0Catalog.find((l) => l.suggestedCode === 'python') ?? judge0Catalog[0];
      applyCatalogSelection(String(preferred.judge0LanguageId));
    } else {
      setSelectedCatalogId('custom');
      setCode('');
      setName('');
      setJudge0LanguageId(71);
      setMonacoLanguage('');
      setDefaultTemplate('');
      void loadJudge0Catalog();
    }
    setModalOpen(true);
  };

  const openEdit = (row: ProgrammingLanguage) => {
    setEditing(row);
    const matched = judge0Catalog.find((p) => p.judge0LanguageId === row.judge0LanguageId);
    setSelectedCatalogId(matched ? String(matched.judge0LanguageId) : 'custom');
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
      render: (row) => <span className="text-[13px] font-medium">{row.code}</span>,
    },
    {
      key: 'name',
      header: 'Tên hiển thị',
      render: (row) => <span className="font-medium text-[#0A0A0A]">{row.name}</span>,
    },
    {
      key: 'monaco',
      header: 'Monaco Mode',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{row.monacoLanguage}</span>,
    },
    {
      key: 'judge0',
      header: 'Judge0 ID',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{row.judge0LanguageId}</span>,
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
        description="Cấu hình ánh xạ Monaco Editor và mã ngôn ngữ Judge0."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm ngôn ngữ
            </Button>
          </div>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <Table
            columns={columns}
            data={languages.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
            rowKey={(r) => r.id}
            loading={loading}
          />
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(languages.length / PAGE_SIZE))}
            totalItems={languages.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa ngôn ngữ' : 'Thêm ngôn ngữ lập trình'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField
            label="Chọn nhanh từ danh sách ngôn ngữ Judge0"
            htmlFor="lang-preset"
            hint={
              catalogLoading
                ? 'Đang tải danh sách ngôn ngữ trực tiếp từ máy chủ Judge0...'
                : catalogError
                  ? catalogError
                  : `Đã tải ${judge0Catalog.length} ngôn ngữ từ Judge0. Chọn để tự động điền thông tin.`
            }
          >
            <Select
              id="lang-preset"
              value={selectedCatalogId}
              disabled={catalogLoading}
              onChange={(e) => applyCatalogSelection(e.target.value)}
              options={[
                ...judge0Catalog.map((p) => ({
                  value: String(p.judge0LanguageId),
                  label: `${p.name} (ID ${p.judge0LanguageId})`,
                })),
                { value: 'custom', label: 'Tùy chỉnh thủ công...' },
              ]}
            />
          </FormField>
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
              className="text-[12px]"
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
