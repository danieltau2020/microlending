export const PLANS = {
  starter:      { name: 'Starter',      price: 44.95,  customerLimit: 10,  userLimit: 1, pdf: false },
  professional: { name: 'Professional', price: 85.50,  customerLimit: 50,  userLimit: 3, pdf: true  },
  enterprise:   { name: 'Enterprise',   price: 245.49, customerLimit: Infinity, userLimit: Infinity, pdf: true }
};

export const TRUST_TIERS = ['new', 'trusted', 'vip', 'blacklisted'];
export const LOAN_STATUSES = ['pending','active','paid','overdue','defaulted','written_off','rolled_over'];
export const REPAYMENT_METHODS = ['cash','bsp_transfer','kina_transfer','credit_bank_transfer','other'];

export const GOV_PAY_WEEKS_2026 = [
  '2026-01-09','2026-01-23','2026-02-06','2026-02-20','2026-03-06','2026-03-20',
  '2026-04-03','2026-04-17','2026-05-01','2026-05-15','2026-05-29','2026-06-12',
  '2026-06-26','2026-07-10','2026-07-24','2026-08-07','2026-08-21','2026-09-04',
  '2026-09-18','2026-10-02','2026-10-16','2026-10-30','2026-11-13','2026-11-27',
  '2026-12-11','2026-12-25'
];

export const PRIVATE_PAY_DAYS = (year) => {
  const days = [];
  for (let m = 0; m < 12; m++) {
    days.push(new Date(year, m, 15));
    const last = new Date(year, m + 1, 0);
    while (last.getDay() === 0 || last.getDay() === 6) last.setDate(last.getDate() - 1);
    days.push(last);
  }
  return days;
};