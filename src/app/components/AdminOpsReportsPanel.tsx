"use client";

import { useEffect, useState } from "react";
import { getAdminOpsReport, getAdminOpsReports, type AdminOpsReportSummary } from "@/app/lib/api";
import { useUI } from "@/i18n/useUI";
import ReportMarkdown from "@/app/components/ReportMarkdown";

const labels = {
  tr: { title: "Sunucu raporları", note: "nginx gecikme raporu her gün 00:05'te sunucuda oluşturulur.", empty: "Henüz rapor yok.", error: "Raporlar yüklenemedi.", retry: "Yenile", loading: "Yükleniyor…", prev: "Önceki", next: "Sonraki", updated: "Güncellendi" },
  en: { title: "Server reports", note: "The nginx latency report is generated on the server daily at 00:05.", empty: "No reports yet.", error: "Could not load reports.", retry: "Refresh", loading: "Loading…", prev: "Previous", next: "Next", updated: "Updated" },
  fr: { title: "Rapports serveur", note: "Le rapport de latence nginx est généré chaque jour à 00:05 sur le serveur.", empty: "Aucun rapport.", error: "Impossible de charger les rapports.", retry: "Actualiser", loading: "Chargement…", prev: "Précédent", next: "Suivant", updated: "Mis à jour" },
};

export default function AdminOpsReportsPanel() {
  const { language, locale } = useUI();
  const text = labels[language];
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [rows, setRows] = useState<AdminOpsReportSummary[]>([]);
  const [pages, setPages] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [report, setReport] = useState<{ id: number; content: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminOpsReports(page).then(result => {
      if (!active) return;
      setRows(result.data);
      setPages(result.pagination.totalPages);
      setSelected(current => current ?? result.data[0]?.id ?? null);
    }).catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, refresh]);

  useEffect(() => {
    if (selected === null) return;
    let active = true;
    getAdminOpsReport(selected).then(result => { if (active) setReport({ id: result.id, content: result.content }); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [selected, refresh]);

  const button = "rounded-lg border px-3 py-2 disabled:opacity-40";
  const current = rows.find(row => row.id === selected);
  const content = report && report.id === selected ? report.content : null;
  return <section className="p-4 sm:p-6 space-y-4 dark:text-gray-100">
    <div className="flex justify-between items-center gap-3">
      <h2 className="text-xl font-semibold">{text.title}</h2>
      <button className={button} disabled={loading} onClick={() => { setLoading(true); setError(false); setRefresh(v => v + 1); }}>{text.retry}</button>
    </div>
    <p className="text-sm text-gray-500">{text.note}</p>
    {loading ? <p role="status">{text.loading}</p> : error ? <p role="alert">{text.error}</p> : rows.length === 0 ? <p>{text.empty}</p> :
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        <div className="w-full lg:w-40 shrink-0 space-y-2">
          <ul className="flex lg:flex-col gap-1 overflow-x-auto">
            {rows.map(row => <li key={row.id}>
              <button type="button" onClick={() => setSelected(row.id)} aria-current={row.id === selected ? "true" : undefined}
                className={`w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${row.id === selected ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 font-semibold" : "hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
                {row.date}
              </button>
            </li>)}
          </ul>
          <div className="flex items-center gap-2 text-sm">
            <button className={button} disabled={page <= 1} onClick={() => { setLoading(true); setPage(p => p - 1); }} aria-label={text.prev}>‹</button>
            <span>{page} / {Math.max(1, pages)}</span>
            <button className={button} disabled={page >= pages} onClick={() => { setLoading(true); setPage(p => p + 1); }} aria-label={text.next}>›</button>
          </div>
        </div>
        <div className="min-w-0 flex-1 rounded-xl border border-gray-200 dark:border-gray-800">
          {current && <p className="border-b border-gray-200 dark:border-gray-800 px-4 py-2 text-xs text-gray-500">
            {text.updated}: {new Date(current.updatedAt).toLocaleString(locale, { timeZone: "Europe/Istanbul" })}
          </p>}
          {content === null ? <p role="status" className="p-4">{text.loading}</p> :
            <div className="p-4"><ReportMarkdown source={content} /></div>}
        </div>
      </div>}
  </section>;
}
