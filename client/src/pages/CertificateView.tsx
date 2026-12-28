import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import {
  Award,
  CheckCircle2,
  Copy,
  Printer,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  Calendar,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface PublicCertificate {
  code: string;
  title: string;
  gradeLevel: string | null;
  averageScore: number;
  totalQuizzes: number;
  issuedAt: string;
  studentName: string;
  categoryName: string;
}

export default function CertificateView() {
  const { code } = useParams<{ code: string }>();
  const { toast } = useToast();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const { data: cert, isLoading, error } = useQuery<PublicCertificate>({
    queryKey: ["/api/public/certificates", code],
    queryFn: async () => {
      const res = await fetch(`/api/public/certificates/${encodeURIComponent(code || "")}`);
      if (!res.ok) throw new Error("Certificado no encontrado");
      return res.json();
    },
    enabled: Boolean(code),
  });

  useEffect(() => {
    if (!cert?.code) return;
    const verifyUrl = `${window.location.origin}/certificado/${cert.code}`;
    QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then(setQrDataUrl)
      .catch((err) => console.error("QR generation error:", err));
  }, [cert?.code]);

  const handleCopyLink = async () => {
    const verifyUrl = `${window.location.origin}/certificado/${cert?.code || code}`;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast({
        title: "Enlace copiado",
        description: "Comparte tu certificado verificable donde quieras.",
      });
    } catch {
      toast({
        title: "No se pudo copiar",
        description: verifyUrl,
        variant: "destructive",
      });
    }
  };

  const formattedDate = cert?.issuedAt
    ? new Intl.DateTimeFormat("es-CO", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(cert.issuedAt))
    : "";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-amber-400 animate-spin" />
        <p className="text-sm text-slate-400">Verificando autenticidad del certificado...</p>
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-400/30 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-red-400" />
        </div>
        <h1 className="text-2xl font-bold">Certificado no encontrado</h1>
        <p className="text-sm text-slate-400 max-w-md">
          El código <span className="font-mono text-slate-200">{code}</span> no corresponde a ningún certificado emitido por AlanMath.
        </p>
        <Link href="/">
          <Button variant="outline" className="border-white/15 text-slate-200 hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Ir a AlanMath
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white py-8 px-4 print:bg-white print:p-0 print:min-h-0">
      <style>{`
        @page { size: landscape; margin: 10mm; }
        @media print {
          body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* Action bar (hidden when printing) */}
      <div className="max-w-5xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/dashboard">
          <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver a AlanMath
          </Button>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            Verificado por AlanMath
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleCopyLink}
            className="border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs font-bold"
          >
            <Copy className="w-3.5 h-3.5 mr-1.5" />
            Copiar enlace
          </Button>
          <Button
            type="button"
            onClick={() => window.print()}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Descargar PDF / Imprimir
          </Button>
        </div>
      </div>

      {/* Certificate Diploma Canvas */}
      <div className="max-w-5xl mx-auto rounded-[2rem] print:rounded-none p-1 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-[0_20px_70px_rgba(245,158,11,0.2)] print:shadow-none">
        <div className="relative rounded-[1.85rem] print:rounded-none bg-white text-slate-900 px-6 sm:px-14 py-10 sm:py-12 overflow-hidden border-[6px] border-double border-amber-500/60">
          {/* Subtle decorative corners */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center text-center space-y-6">
            {/* Brand Header */}
            <div className="flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 text-amber-300 text-xs font-black uppercase tracking-[0.25em]">
                <Award className="w-4 h-4" />
                AlanMath · Academia Interactiva
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-slate-500 mt-2">
                Certificado Oficial de Maestría
              </p>
            </div>

            {/* Recipient */}
            <div className="space-y-2 py-2">
              <p className="text-sm text-slate-600 font-medium">Se otorga con honor a</p>
              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight font-serif">
                {cert.studentName}
              </h1>
              <div className="h-1 w-40 mx-auto rounded-full bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-400" />
            </div>

            {/* Achievement */}
            <div className="max-w-2xl space-y-2">
              <p className="text-sm sm:text-base text-slate-600">
                por haber completado satisfactoriamente el dominio completo de
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-indigo-900">
                {cert.title}
              </h2>
            </div>

            {/* Metrics */}
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 pt-1">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <div className="text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Promedio Final</div>
                  <div className="text-base font-black text-slate-900">{Number(cert.averageScore).toFixed(1)} / 10</div>
                </div>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 border border-slate-200">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <div className="text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Evaluaciones</div>
                  <div className="text-base font-black text-slate-900">{cert.totalQuizzes} completadas</div>
                </div>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 border border-slate-200">
                <Calendar className="w-4 h-4 text-amber-600" />
                <div className="text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Fecha de Emisión</div>
                  <div className="text-sm font-bold text-slate-900">{formattedDate}</div>
                </div>
              </div>
            </div>

            {/* Footer: Signature + Seal + QR */}
            <div className="w-full pt-6 mt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-center sm:text-left">
                <div className="font-serif italic text-xl font-bold text-slate-800">AlanMath</div>
                <div className="h-px w-44 bg-slate-400 my-1 mx-auto sm:mx-0" />
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Dirección Académica
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center border-4 border-emerald-200 shadow-md">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 mt-1">
                  Verificado
                </span>
              </div>

              <div className="flex items-center gap-3">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR de verificación ${cert.code}`}
                    className="w-20 h-20 rounded-lg border border-slate-300 p-1 bg-white"
                  />
                )}
                <div className="text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Código único
                  </div>
                  <div className="font-mono text-sm font-black text-slate-900">
                    {cert.code}
                  </div>
                  <div className="text-[10px] text-slate-500 max-w-[140px] leading-tight mt-0.5">
                    Escanea el QR para comprobar su validez
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
