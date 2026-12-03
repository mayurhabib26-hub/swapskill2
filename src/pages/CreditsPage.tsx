import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Coins, Gift, Lock, Receipt, RotateCcw, ShieldCheck, Wallet } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useApp } from '../context/AppContext';
import { SESSION_DURATIONS, STARTER_CREDITS, sessionCreditCost } from '../lib/credits';
import type { TransactionType } from '../types';

const transactionTypes = {
  starter: { label: 'Starter credits', filterLabel: 'Starter credits', Icon: Gift },
  held: { label: 'Booking hold', filterLabel: 'Booking holds', Icon: Lock },
  earned: { label: 'Earned', filterLabel: 'Earned', Icon: ArrowDownLeft },
  released: { label: 'Spent', filterLabel: 'Spent', Icon: ArrowUpRight },
  refunded: { label: 'Refund', filterLabel: 'Refunds', Icon: RotateCcw },
};

export function CreditsPage() {
  const { currentUser, transactions, isDbLoading } = useApp();
  const [filter, setFilter] = useState<TransactionType | ''>('');
  const earned = transactions.reduce((total, transaction) =>
    transaction.type === 'earned' ? total + transaction.amount : total, 0);
  const spent = transactions.reduce((total, transaction) =>
    transaction.type === 'released' ? total + Math.abs(transaction.amount) : total, 0);
  const activity = filter ? transactions.filter((transaction) => transaction.type === filter) : transactions;
  const totals = [
    { label: 'On hold', amount: currentUser.creditsHeld, Icon: Lock },
    { label: 'Earned', amount: earned, Icon: ArrowDownLeft },
    { label: 'Spent', amount: spent, Icon: ArrowUpRight },
  ];

  return (
    <AppShell pageTitle="Credits & Wallet" showSkillSearch={false}>
      <div className="space-y-6">
        <header>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">Credit wallet</h1>
          <p className="mt-1.5 text-sm text-[#51647B]">Earn credits by teaching and use them to book lessons.</p>
        </header>

        <section aria-label="Credit balances" className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
          <div className="flex items-start justify-between gap-4 rounded-2xl bg-gradient-to-br from-[#102942] to-[#164752] px-5 py-5 text-white shadow-soft sm:px-6">
            <dl>
              <dt className="text-sm font-semibold text-[#D4EBE6]">Available credits</dt>
              <dd className="mt-2 font-heading text-5xl font-extrabold leading-none tabular-nums">{currentUser.creditsAvailable}</dd>
            </dl>
            <span className="rounded-xl bg-white/10 p-2.5 text-[#C8EEE1]">
              <Wallet aria-hidden="true" className="h-5 w-5" />
            </span>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-[#E2EAE6] overflow-hidden rounded-2xl border border-[#DCE9E3] bg-white shadow-soft">
            {totals.map(({ label, amount, Icon }) => (
              <div key={label} className="flex min-w-0 flex-col justify-center gap-1.5 p-3.5 sm:p-5">
                <Icon aria-hidden="true" className="mb-1 h-4 w-4 text-[#137453]" />
                <dt className="text-xs font-semibold text-[#51647B] sm:text-sm">{label}</dt>
                <dd className="font-heading text-2xl font-extrabold leading-none tabular-nums text-[#152238] sm:text-3xl">{amount}</dd>
              </div>
            ))}
          </dl>
        </section>

        <details className="group rounded-xl border border-[#D5E6DE] bg-[#EEF5F1]">
          <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-3.5 text-sm font-bold text-[#0C5B41] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#137453] [&::-webkit-details-marker]:hidden">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" /> How credits work
            <ChevronDown aria-hidden="true" className="ml-auto h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="space-y-3 border-t border-[#D5E6DE] px-4 py-4 text-sm text-[#28445D]">
            <dl aria-label="Session prices" className="grid grid-cols-3 gap-2">
              {SESSION_DURATIONS.map((duration) => (
                <div key={duration} className="rounded-lg bg-white px-2.5 py-2">
                  <dt className="text-xs text-[#51647B]">{duration} min</dt>
                  <dd className="font-bold text-[#152238]">{sessionCreditCost(duration)} credits</dd>
                </div>
              ))}
            </dl>
            <p>New accounts receive {STARTER_CREDITS} starter credits. Credits never expire and can only be used for lessons.</p>
            <p>Credits go on hold when you book and are paid to the teacher once you both confirm completion. If the teacher cancels or a no-show refund is approved, the credits return to your wallet.</p>
          </div>
        </details>

        <section aria-labelledby="transaction-history" className="overflow-hidden rounded-2xl border border-[#DCE9E3] bg-white shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2EAE6] px-4 py-4 sm:px-6">
            <h2 id="transaction-history" className="font-heading text-lg font-extrabold text-[#152238]">Transaction history</h2>
            <select aria-label="Filter transactions" value={filter} onChange={(event) => setFilter(event.target.value as TransactionType | '')}
              className="rounded-xl border border-[#D5E6DE] bg-[#F7FAF8] px-3 py-2 text-sm font-medium text-[#152238] focus:outline-none focus:ring-2 focus:ring-[#137453]">
              <option value="">All transactions</option>
              {Object.entries(transactionTypes).map(([type, { filterLabel }]) => <option key={type} value={type}>{filterLabel}</option>)}
            </select>
          </div>
          {isDbLoading && transactions.length === 0 ? (
            <p role="status" className="p-5 text-sm text-[#51647B]">Loading transactions…</p>
          ) : activity.length > 0 ? (
            <ul className="divide-y divide-[#EAF0ED] px-4 sm:px-6">
              {activity.map((transaction) => {
                const { Icon, label } = transactionTypes[transaction.type] ?? { Icon: Coins, label: 'Transaction' };
                const incoming = transaction.amount > 0;
                return (
                  <li key={transaction.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 py-3.5 sm:gap-3.5">
                    <span className={`rounded-lg p-2 ${transaction.status === 'escrow' ? 'bg-[#FBF0DA] text-[#85510C]' : 'bg-[#EDF5F0] text-[#137453]'}`}>
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#152238]">{label}</p>
                      <p className="mt-0.5 break-words text-xs leading-relaxed text-[#51647B] sm:text-sm">{transaction.description}</p>
                      {transaction.status !== 'completed' && <p className="mt-1 text-xs font-semibold text-[#85510C]">
                        {transaction.status === 'escrow' ? 'On hold' : 'Pending'}
                      </p>}
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-extrabold tabular-nums ${incoming ? 'text-[#137453]' : 'text-[#152238]'}`}>
                        {incoming ? '+' : ''}{transaction.amount}<span className="sr-only"> credits</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#51647B]">{transaction.date}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 p-7 text-center">
              <span className="rounded-lg bg-[#EDF5F0] p-2.5 text-[#137453]"><Receipt aria-hidden="true" className="h-5 w-5" /></span>
              <p className="text-sm font-bold text-[#152238]">{filter ? 'No transactions match this filter' : 'No transactions yet'}</p>
              {filter && <button type="button" onClick={() => setFilter('')} className="text-sm font-bold text-[#063F83] hover:underline">Show all transactions</button>}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
