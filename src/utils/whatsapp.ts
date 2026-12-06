export function normalizeWhatsAppPhone(rawPhone?: string): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 10 && !digits.startsWith('90')) {
    return `90${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `90${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(rawPhone: string | undefined, message: string): string {
  const normalized = normalizeWhatsAppPhone(rawPhone);
  if (normalized.length < 10) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildMemberApprovedWhatsAppMessage(memberName: string): string {
  return `Merhaba ${memberName}, Şıhlı Yardımlaşma ve Dayanışma Derneği üyeliğiniz yönetici tarafından onaylanmıştır. Uygulamayı açarak hemen giriş yapabilirsiniz.`;
}

export function buildSupportReportWhatsAppMessage(context?: {
  fullName?: string;
  phone?: string;
  statusLabel?: string;
}): string {
  const lines = [
    'Merhaba Şıhlı Yardımlaşma ve Dayanışma Derneği Yetkilisi, uygulama üzerinden bir sorun bildirmek istiyorum.',
  ];
  if (context?.fullName) {
    lines.push(`Ad Soyad: ${context.fullName}`);
  }
  if (context?.phone) {
    lines.push(`Telefon: ${context.phone}`);
  }
  if (context?.statusLabel) {
    lines.push(`Üyelik Durumu: ${context.statusLabel}`);
  }
  lines.push('Sorunum: ');
  return lines.join('\n');
}
