'use client';
import { useCallback, useState } from 'react';
import { FileSpreadsheet, Upload, X, CheckCircle2, AlertCircle, Download } from 'lucide-react';

interface ExcelDropZoneProps {
  onFileParsed: (data: Record<string, string>[]) => void;
  parseFile: (file: File) => Promise<Record<string, string>[]>;
  templateHeaders?: string[];
  templateSample?: Record<string, string>;
  templateFilename?: string;
  accept?: string;
  hint?: string;
}

export default function ExcelDropZone({
  onFileParsed, parseFile, templateHeaders, templateSample, templateFilename, hint,
}: ExcelDropZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [rowCount, setRowCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const processFile = useCallback(async (f: File) => {
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) {
      setStatus('error');
      setErrorMsg('엑셀 파일(.xlsx, .xls, .csv)만 지원합니다.');
      return;
    }
    setFile(f);
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await parseFile(f);
      if (data.length === 0) {
        setStatus('error');
        setErrorMsg('파일에 데이터가 없습니다.');
        return;
      }
      setRowCount(data.length);
      setStatus('success');
      onFileParsed(data);
    } catch (e) {
      setStatus('error');
      setErrorMsg('파일 파싱 중 오류가 발생했습니다.');
    }
  }, [parseFile, onFileParsed]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  }, [processFile]);

  const onInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
    e.target.value = '';
  }, [processFile]);

  const reset = () => {
    setFile(null);
    setStatus('idle');
    setRowCount(0);
    setErrorMsg('');
  };

  const downloadTemplate = async () => {
    if (!templateHeaders || !templateSample || !templateFilename) return;
    const { createTemplate } = await import('@/lib/excel-utils');
    createTemplate(templateHeaders, templateFilename, templateSample);
  };

  return (
    <div className="space-y-3">
      {/* 드롭존 */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200
          ${dragOver ? 'border-blue-500 bg-blue-50 scale-[1.01]' : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/50'}
          ${status === 'success' ? 'border-green-400 bg-green-50' : ''}
          ${status === 'error' ? 'border-red-400 bg-red-50' : ''}
        `}
      >
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={onInputChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        {status === 'loading' && (
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-blue-600 font-medium">파일 파싱 중...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 size={40} className="text-green-500" />
            <div>
              <p className="text-sm font-semibold text-green-700">{file?.name}</p>
              <p className="text-xs text-green-600 mt-0.5">{rowCount}개 행 파싱 완료</p>
            </div>
            <button onClick={reset} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 underline">
              <X size={12} />다른 파일 선택
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-3">
            <AlertCircle size={40} className="text-red-500" />
            <p className="text-sm font-medium text-red-600">{errorMsg}</p>
            <button onClick={reset} className="text-xs text-slate-500 hover:text-slate-700 underline">
              다시 시도
            </button>
          </div>
        )}

        {status === 'idle' && (
          <div className="flex flex-col items-center gap-3 pointer-events-none">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${dragOver ? 'bg-blue-200' : 'bg-slate-200'}`}>
              <FileSpreadsheet size={28} className={dragOver ? 'text-blue-600' : 'text-slate-500'} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700">엑셀 파일을 여기에 끌어다 놓으세요</p>
              <p className="text-xs text-slate-500 mt-1">또는 클릭하여 파일 선택 · .xlsx, .xls, .csv 지원</p>
              {hint && <p className="text-xs text-blue-600 mt-2">{hint}</p>}
            </div>
          </div>
        )}
      </div>

      {/* 템플릿 다운로드 */}
      {templateHeaders && (
        <button onClick={downloadTemplate} className="btn-secondary text-xs py-1.5">
          <Download size={13} />
          엑셀 양식 다운로드
        </button>
      )}
    </div>
  );
}
