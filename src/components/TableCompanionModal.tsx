import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  BellRing,
  Check,
  Copy,
  CreditCard,
  Gamepad2,
  Mail,
  Receipt,
  Sparkles,
  Star,
  Users,
  Wifi,
  X,
} from "lucide-react";
import type {
  RestaurantOrder,
  SiteContent,
  TableGameMatch,
  WaiterCall,
} from "../../shared/types";
import {
  callWaiter,
  fetchMyReservations,
  fetchTableGames,
  formatINR,
  sendTableGameAction,
  settleTableBill,
  submitGuestReview,
  type SettledPaymentReceipt,
} from "../lib/api";

export type CompanionTab = "wifi" | "games" | "waiter" | "pay";

interface TableCompanionModalProps {
  open: boolean;
  initialTab?: CompanionTab;
  onClose: () => void;
  tableNumber: string;
  siteContent: SiteContent;
}

const TRIVIA_BANK = [
  {
    q: "Which border heritage landmark is NORTH 6 situated next to?",
    options: ["Wagah Border", "Akhaura Border", "Dawki Border"],
    ans: 1,
  },
  {
    q: "Which traditional Tripuri culinary technique inspires NORTH 6's Heritage Menu?",
    options: ["Bamboo Shoot Slow-Cooking", "Deep-Dish Baking", "Raw Sushi Curing"],
    ans: 0,
  },
  {
    q: "How many signature wok sauces are in Mandarin Court's Wok Matrix?",
    options: ["3 Sauces", "5 Sauces", "7 Sauces"],
    ans: 2,
  },
  {
    q: "What is the capacity of The Grand Majestic Hall?",
    options: ["Up to 150 Guests", "Up to 500 Guests", "Up to 80 Guests"],
    ans: 1,
  },
];

const REVIEW_TAGS = [
  "Delicious Food",
  "Fast Kitchen",
  "Great Vibe",
  "Friendly Staff",
  "Clean Table",
];

export const TableCompanionModal: React.FC<TableCompanionModalProps> = ({
  open,
  initialTab = "wifi",
  onClose,
  tableNumber,
  siteContent,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<CompanionTab>(initialTab);
  const [wifiCopied, setWifiCopied] = useState(false);

  // Waiter Call State
  const [waiterSent, setWaiterSent] = useState<string>("");
  const [waiterNote, setWaiterNote] = useState("");
  const [sendingWaiter, setSendingWaiter] = useState(false);

  // Games State (Cross-Table & Same-Table Multiplayer)
  const [games, setGames] = useState<TableGameMatch[]>([]);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaFeedback, setTriviaFeedback] = useState("");
  const [bonusPoints, setBonusPoints] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("n6_bonus_points") || "0");
    } catch {
      return 0;
    }
  });

  // Bill Split, Pay, Email Receipt & 1-Tap Review
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [splitCount, setSplitCount] = useState(2);
  const [tipPct, setTipPct] = useState<number>(10);
  const [paymentMethod, setPaymentMethod] = useState<
    "UPI / Google Pay" | "Apple Pay" | "Card" | "Bank Transfer" | "Cash"
  >("UPI / Google Pay");
  const [receiptEmail, setReceiptEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [receipt, setReceipt] = useState<SettledPaymentReceipt | null>(null);

  // 1-Tap Review State
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["Delicious Food"]);
  const [reviewSent, setReviewSent] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    fetchMyReservations().then((r) => setOrders(r.orders || [])).catch(() => {});
    fetchTableGames().then((r) => setGames(r.games || [])).catch(() => {});

    const timer = setInterval(() => {
      if (tab === "games") {
        fetchTableGames().then((r) => setGames(r.games || [])).catch(() => {});
      } else if (tab === "pay" || tab === "wifi") {
        fetchMyReservations().then((r) => setOrders(r.orders || [])).catch(() => {});
      }
    }, 3500);
    return () => clearInterval(timer);
  }, [open, tab]);

  const addBonus = (pts: number) => {
    setBonusPoints((prev) => {
      const next = prev + pts;
      try {
        localStorage.setItem("n6_bonus_points", String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const orderPoints = orders.reduce(
    (sum, o) => sum + (o.rewardPointsEarned || Math.floor(o.totalAmount / 20)),
    0
  );
  const totalRewards = orderPoints + bonusPoints;

  const unpaidOrders = orders.filter(
    (o) => o.paymentStatus !== "Paid" && o.status !== "Cancelled"
  );
  const billSubtotal = unpaidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const tipAmount = Math.round((billSubtotal * tipPct) / 100);
  const grandTotal = billSubtotal + tipAmount;
  const perPerson = Math.ceil(grandTotal / Math.max(1, splitCount));

  const tttMatches = games.filter((g) => g.gameType === "tictactoe");
  const activeTtt =
    tttMatches.find((g) => g.id === activeMatchId) ||
    tttMatches.find((g) => g.hostTable === tableNumber || g.guestTable === tableNumber);
  const triviaMatch = games.find((g) => g.gameType === "trivia");

  const handleWaiterPreset = async (reqType: WaiterCall["requestType"]) => {
    setSendingWaiter(true);
    try {
      await callWaiter({
        tableNumber,
        requestType: reqType,
        note: waiterNote,
        _hp: honeypot,
      });
      setWaiterSent(`${reqType} alert sent for ${tableNumber}! Staff is on the way.`);
      setWaiterNote("");
      setTimeout(() => setWaiterSent(""), 4500);
    } catch {
      setWaiterSent("Could not notify right now. Please try again.");
    } finally {
      setSendingWaiter(false);
    }
  };

  const handleCreateOrJoinTtt = async (matchId?: string) => {
    const res = await sendTableGameAction({
      action: matchId ? "join_ttt" : "create_ttt",
      matchId,
      tableNumber,
    });
    setGames(res.games);
    setActiveMatchId(res.match.id);
  };

  const handleTttMove = async (cellIndex: number) => {
    if (!activeTtt) return;
    const res = await sendTableGameAction({
      action: "move_ttt",
      matchId: activeTtt.id,
      tableNumber,
      cellIndex,
    });
    setGames(res.games);
  };

  const handleTriviaAnswer = async (idx: number) => {
    const q = TRIVIA_BANK[triviaIdx % TRIVIA_BANK.length];
    const correct = idx === q.ans;
    const delta = correct ? 20 : 5;
    setTriviaFeedback(correct ? "+20 pts! Correct!" : "+5 pts for playing!");
    addBonus(delta);
    try {
      const res = await sendTableGameAction({
        action: "trivia_score",
        tableNumber,
        scoreDelta: delta,
      });
      setGames(res.games);
    } catch {
      // Offline resilient fallback
    }
    setTimeout(() => {
      setTriviaFeedback("");
      setTriviaIdx((i) => (i + 1) % TRIVIA_BANK.length);
    }, 900);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (unpaidOrders.length === 0) return;
    setPayError("");
    setPaying(true);
    try {
      const res = await settleTableBill({
        orderIds: unpaidOrders.map((o) => o.id),
        paymentMethod,
        tipAmount,
        splitCount,
        receiptEmail,
        _hp: honeypot,
      });
      setReceipt(res);
      setOrders((prev) =>
        prev.map((o) => (res.orders.find((s) => s.id === o.id) || o))
      );
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Payment failed.");
    } finally {
      setPaying(false);
    }
  };

  const handleQuickReview = async (star: number) => {
    setRating(star);
    try {
      const res = await submitGuestReview({
        tableNumber,
        rating: star,
        tags: selectedTags,
        _hp: honeypot,
      });
      addBonus(res.bonusPoints);
      setReviewSent(true);
    } catch {
      // Ignore duplicate burst errors cleanly
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="companion-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-1rem)] max-w-2xl overflow-hidden rounded-3xl border border-[#C5A059]/60 bg-[#F8F4EA] p-0 text-[#1B3022] shadow-2xl sm:w-full"
    >
      <div className="flex items-center justify-between bg-[#1B3022] px-5 py-4 text-[#F8F4EA]">
        <div>
          <span className="font-clean text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
            {tableNumber} · Smart Dining Companion
          </span>
          <h2 id="companion-title" className="font-royal text-2xl sm:text-3xl">
            Table Lounge &amp; Checkout
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Table Companion"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A059]/45 text-[#F8F4EA] hover:bg-[#13808E]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* 4 Clean Touch Tabs */}
      <div className="grid grid-cols-4 border-b border-[#1B3022]/15 bg-[#EFE8D8]">
        {[
          { id: "wifi" as const, label: "Wi-Fi & Pts", icon: Wifi },
          { id: "games" as const, label: "Games", icon: Gamepad2 },
          { id: "waiter" as const, label: "Call Staff", icon: BellRing },
          { id: "pay" as const, label: "Split & Pay", icon: CreditCard },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`font-clean flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-bold transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
                active
                  ? "bg-[#13808E] text-[#F8F4EA]"
                  : "text-[#1B3022] hover:bg-[#F8F4EA]/60"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="max-h-[75vh] overflow-y-auto p-5 sm:p-6">
        <input
          type="text"
          name="_hp"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        {/* TAB 1: WI-FI ACCESS & REWARDS WALLET */}
        {tab === "wifi" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#C5A059]/50 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#13808E]/15 text-[#13808E]">
                    <Wifi className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-clean text-[11px] font-bold uppercase tracking-wider text-[#13808E]">
                      Complimentary Guest Wi-Fi
                    </div>
                    <div className="font-royal text-2xl text-[#1B3022]">
                      {siteContent.wifiSsid || "NORTH6_GUEST_5G"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(siteContent.wifiPassword || "N6BorderEstate");
                    setWifiCopied(true);
                    setTimeout(() => setWifiCopied(false), 2000);
                  }}
                  className="font-clean inline-flex items-center gap-1.5 rounded-full bg-[#1B3022] px-4 py-2 text-xs font-bold text-[#C5A059]"
                >
                  {wifiCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {wifiCopied ? "Copied!" : "Copy Key"}
                </button>
              </div>
              <div className="mt-3 rounded-xl bg-[#F8F4EA] px-4 py-2.5 font-mono text-sm font-bold text-[#1B3022]">
                Password: {siteContent.wifiPassword || "N6BorderEstate"}
              </div>
            </div>

            <div className="rounded-2xl bg-[#1B3022] p-5 text-[#F8F4EA]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-clean text-[11px] font-bold uppercase tracking-wider text-[#C5A059]">
                    NORTH 6 Loyalty Wallet
                  </div>
                  <div className="font-royal mt-1 text-4xl text-white">
                    {totalRewards} Crown Pts
                  </div>
                </div>
                <Award className="h-10 w-10 text-[#C5A059]" />
              </div>
              <div className="font-clean mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-xl bg-white/10 p-2">
                  <div className="font-bold text-[#C5A059]">100 pts</div>
                  Free Espresso
                </div>
                <div className="rounded-xl bg-white/10 p-2">
                  <div className="font-bold text-[#C5A059]">250 pts</div>
                  ₹150 Off Dessert
                </div>
                <div className="rounded-xl bg-white/10 p-2">
                  <div className="font-bold text-[#C5A059]">500 pts</div>
                  Chef&apos;s Platter
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MULTIPLAYER TABLE GAMES */}
        {tab === "games" && (
          <div className="space-y-5">
            {/* Cross-Table or Partner Tic-Tac-Toe */}
            <div className="rounded-2xl border border-[#C5A059]/45 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-clean text-[11px] font-bold uppercase tracking-wider text-[#13808E]">
                    Partner or Cross-Table Versus
                  </div>
                  <h3 className="font-royal text-2xl text-[#1B3022]">Table Tic-Tac-Toe</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreateOrJoinTtt()}
                  className="font-clean rounded-full bg-[#1B3022] px-4 py-2 text-xs font-bold text-[#C5A059]"
                >
                  New Match ({tableNumber})
                </button>
              </div>

              {tttMatches.filter((m) => m.status === "Waiting" && m.hostTable !== tableNumber).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {tttMatches
                    .filter((m) => m.status === "Waiting" && m.hostTable !== tableNumber)
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleCreateOrJoinTtt(m.id)}
                        className="font-clean inline-flex items-center gap-1.5 rounded-full border border-[#13808E] bg-[#13808E]/10 px-3 py-1 text-xs font-bold text-[#13808E]"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Challenge {m.hostTable}
                      </button>
                    ))}
                </div>
              )}

              {activeTtt && activeTtt.board && (
                <div className="mt-4 flex flex-col items-center">
                  <div className="font-clean mb-2 text-xs font-semibold text-[#13808E]">
                    {activeTtt.winner
                      ? activeTtt.winner === "Draw"
                        ? "Match Draw!"
                        : `Winner: ${activeTtt.winner}`
                      : `${activeTtt.hostTable} (X) vs ${activeTtt.guestTable || "Table Partner"} (O) · Turn: ${activeTtt.turn}`}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {activeTtt.board.map((cell, i) => (
                      <button
                        key={i}
                        type="button"
                        disabled={cell !== null || activeTtt.status === "Finished"}
                        onClick={() => handleTttMove(i)}
                        className="font-royal flex h-16 w-16 items-center justify-center rounded-2xl border border-[#1B3022]/20 bg-[#F8F4EA] text-3xl text-[#1B3022] hover:border-[#13808E] disabled:opacity-90"
                      >
                        {cell === "X" ? (
                          <span className="text-[#13808E]">X</span>
                        ) : cell === "O" ? (
                          <span className="text-[#8F5E00]">O</span>
                        ) : (
                          ""
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Live Culinary Trivia Leaderboard Across Tables */}
            <div className="rounded-2xl border border-[#13808E]/30 bg-[#EFE8D8] p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#13808E]" />
                  <h3 className="font-royal text-2xl text-[#1B3022]">Live Table Trivia</h3>
                </div>
                {triviaFeedback && (
                  <span className="font-clean rounded-full bg-[#13808E] px-3 py-1 text-xs font-bold text-white">
                    {triviaFeedback}
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm font-semibold text-[#1B3022]">
                {TRIVIA_BANK[triviaIdx % TRIVIA_BANK.length].q}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {TRIVIA_BANK[triviaIdx % TRIVIA_BANK.length].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleTriviaAnswer(idx)}
                    className="font-clean rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2.5 text-left text-xs font-semibold text-[#1B3022] hover:border-[#13808E] hover:bg-[#13808E] hover:text-white"
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {triviaMatch && Object.keys(triviaMatch.scores).length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1B3022]/10 pt-3">
                  {Object.entries(triviaMatch.scores)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5)
                    .map(([tbl, sc]) => (
                      <span
                        key={tbl}
                        className="font-clean rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#1B3022]"
                      >
                        {tbl}: {sc} pts
                      </span>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ONE-TAP WAITER CALL */}
        {tab === "waiter" && (
          <div className="space-y-4">
            <p className="text-sm text-[#1B3022]/80">
              Tap any option below — your request pings the staff Live Floor Map instantly for <strong>{tableNumber}</strong>.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  "Need Waiter",
                  "Water & Ice",
                  "Cutlery & Napkins",
                  "Request Bill",
                ] as const
              ).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={sendingWaiter}
                  onClick={() => handleWaiterPreset(preset)}
                  className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#C5A059]/50 bg-white px-4 py-3 text-sm font-bold text-[#1B3022] shadow-xs transition-all hover:bg-[#1B3022] hover:text-[#C5A059] active:scale-[0.98]"
                >
                  <BellRing className="h-4 w-4 text-[#13808E]" />
                  {preset}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={waiterNote}
              maxLength={180}
              onChange={(e) => setWaiterNote(e.target.value)}
              placeholder="Optional quick note (e.g. extra lime, high chair)..."
              className="min-h-[44px] w-full rounded-xl border border-[#1B3022]/20 bg-white px-4 py-2.5 text-sm"
            />

            {waiterSent && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-2xl bg-[#13808E] px-4 py-3 text-xs font-bold text-white"
              >
                <Check className="h-4 w-4" />
                {waiterSent}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SPLIT BILL, TIP, MULTI-METHOD PAY, EMAIL RECEIPT & 1-TAP REVIEW */}
        {tab === "pay" && (
          <div className="space-y-5">
            {receipt ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#13808E]/35 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#13808E]">
                      <Receipt className="h-5 w-5" />
                      <span className="font-clean text-xs font-bold uppercase tracking-wider">
                        Paid · {receipt.receiptId}
                      </span>
                    </div>
                    <span className="font-clean rounded-full bg-[#1B3022] px-3 py-1 text-xs font-bold text-[#C5A059]">
                      +{receipt.pointsEarned} Pts Earned
                    </span>
                  </div>
                  <div className="font-royal mt-2 text-3xl text-[#1B3022]">
                    {formatINR(receipt.grandTotal)}
                  </div>
                  <div className="font-clean mt-1 text-xs text-[#1B3022]/75">
                    Method: <strong>{receipt.paymentMethod}</strong> · Split {receipt.splitCount}× ({formatINR(receipt.perPersonAmount)} each)
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#EFE8D8] px-3 py-2 text-xs font-semibold text-[#1B3022]">
                    <Mail className="h-4 w-4 text-[#13808E]" />
                    Instant receipt sent to {receipt.receiptEmail}
                  </div>
                </div>

                {/* 1-Tap Guest Review */}
                <div className="rounded-2xl border border-[#C5A059]/45 bg-[#EFE8D8] p-5 text-center">
                  <div className="font-royal text-2xl text-[#1B3022]">
                    {reviewSent ? "Thank You for Reviewing!" : "1-Tap Review (+25 Pts)"}
                  </div>
                  <div className="mt-3 flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleQuickReview(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1 transition-transform hover:scale-125"
                      >
                        <Star
                          className={`h-8 w-8 ${
                            star <= rating
                              ? "fill-[#C5A059] text-[#C5A059]"
                              : "text-[#1B3022]/25"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {REVIEW_TAGS.map((tg) => {
                      const active = selectedTags.includes(tg);
                      return (
                        <button
                          key={tg}
                          type="button"
                          onClick={() =>
                            setSelectedTags((prev) =>
                              active ? prev.filter((x) => x !== tg) : [...prev, tg]
                            )
                          }
                          className={`font-clean rounded-full border px-3 py-1 text-[11px] font-semibold ${
                            active
                              ? "border-[#13808E] bg-[#13808E] text-white"
                              : "border-[#1B3022]/20 bg-white text-[#1B3022]"
                          }`}
                        >
                          {tg}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : unpaidOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#1B3022]/25 bg-white p-8 text-center">
                <p className="font-royal text-2xl text-[#1B3022]">No Open Bill Yet</p>
                <p className="mt-1 text-sm text-[#1B3022]/70">
                  Place an order from the Menu first — your live bill, split calculator, and payment methods will appear right here.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePaySubmit} className="space-y-4">
                <div className="rounded-2xl border border-[#1B3022]/15 bg-white p-4">
                  <div className="flex justify-between text-sm">
                    <span>Open Orders ({unpaidOrders.length})</span>
                    <span className="font-bold">{formatINR(billSubtotal)}</span>
                  </div>

                  {/* Split Bill Selector */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#1B3022]/10 pt-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#13808E]">
                      Split Bill
                    </span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 6].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSplitCount(n)}
                          className={`font-clean h-8 w-8 rounded-lg text-xs font-bold ${
                            splitCount === n
                              ? "bg-[#1B3022] text-[#C5A059]"
                              : "bg-[#EFE8D8] text-[#1B3022]"
                          }`}
                        >
                          {n}×
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tip Selector */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#1B3022]/10 pt-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8F5E00]">
                      Add Tip ({formatINR(tipAmount)})
                    </span>
                    <div className="flex gap-1.5">
                      {[0, 5, 10, 15].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTipPct(pct)}
                          className={`font-clean rounded-lg px-2.5 py-1 text-xs font-bold ${
                            tipPct === pct
                              ? "bg-[#13808E] text-white"
                              : "bg-[#EFE8D8] text-[#1B3022]"
                          }`}
                        >
                          {pct === 0 ? "No Tip" : `${pct}%`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between border-t border-[#1B3022]/15 pt-3">
                    <div>
                      <div className="font-clean text-xs text-[#1B3022]/70">
                        {splitCount > 1 ? `Each Pays (${splitCount} Guests)` : "Total Payable"}
                      </div>
                      <div className="font-royal text-3xl text-[#1B3022]">
                        {formatINR(splitCount > 1 ? perPerson : grandTotal)}
                      </div>
                    </div>
                    {splitCount > 1 && (
                      <span className="font-clean text-xs font-semibold text-[#13808E]">
                        Full Total: {formatINR(grandTotal)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Multi-Method Payment */}
                <div>
                  <div className="font-clean mb-2 text-xs font-bold uppercase tracking-wider text-[#1B3022]/80">
                    Payment Method
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        "UPI / Google Pay",
                        "Apple Pay",
                        "Card",
                        "Bank Transfer",
                        "Cash",
                      ] as const
                    ).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`font-clean rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                          paymentMethod === m
                            ? "border-[#1B3022] bg-[#1B3022] text-[#C5A059]"
                            : "border-[#1B3022]/20 bg-white text-[#1B3022]"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pay-receipt-email"
                    className="font-clean mb-1 block text-xs font-bold uppercase tracking-wider text-[#1B3022]/80"
                  >
                    Email for Instant Receipt *
                  </label>
                  <input
                    id="pay-receipt-email"
                    type="email"
                    required
                    value={receiptEmail}
                    onChange={(e) => setReceiptEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="min-h-[44px] w-full rounded-xl border border-[#1B3022]/20 bg-white px-4 py-2.5 text-sm"
                  />
                </div>

                {payError && (
                  <p role="alert" className="text-xs font-semibold text-[#8F5E00]">
                    {payError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={paying}
                  className="min-h-[48px] w-full rounded-2xl bg-[#1B3022] py-3.5 text-xs font-bold uppercase tracking-wider text-[#C5A059] shadow-lg hover:bg-[#13808E] hover:text-white disabled:opacity-60"
                >
                  {paying
                    ? "Processing Payment..."
                    : `Pay ${formatINR(grandTotal)} & Send Email Receipt`}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
};
