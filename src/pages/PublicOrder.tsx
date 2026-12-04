import { Bike, CheckCircle2, Copy, Loader2, MessageCircle, Minus, Plus, ShoppingBag, Users } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import Logo from '../components/Logo';
import { cx } from '../components/ui';
import { productLabel } from '../lib/calc';
import { brl, capFirst, fmtPattern, parseDay } from '../lib/format';
import { pixPayload } from '../lib/pix';
import { supabase } from '../lib/supabase';
import type { AppSettings, DeliveryZone } from '../lib/types';
import { checkPhone } from '../lib/phone';
import { WHATSAPP_GROUP } from '../lib/messages';
import { quoteDelivery, type DeliveryQuote } from '../lib/deliveryQuote';

/** WhatsApp da GOBÊ (só números, com 55 + DDD) */
const WHATSAPP = '5551994423535';

interface MenuProduct {
  id: string;
  name: string;
  flavor: string | null;
  price: number;
}
interface MenuCombo {
  id: string;
  name: string;
  trad: number;
  rech: number;
  price: number;
  normal: number;
}
/** combo no carrinho: o produto escolhido para cada brownie do combo */
interface CartCombo {
  key: string;
  id: string;
  trad: string[];
  rech: string[];
}
interface MenuDay {
  date: string;
  full: boolean;
}

const wa = (text: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

export default function PublicOrder() {
  const [menu, setMenu] = useState<{
    products: MenuProduct[];
    days: MenuDay[];
    pix: AppSettings['pix'] | null;
    zones: DeliveryZone[];
    combos: MenuCombo[];
    comboOptions: { trad: MenuProduct[]; rech: MenuProduct[] };
  } | null>(null);
  const [cartCombos, setCartCombos] = useState<CartCombo[]>([]);
  const [zone, setZone] = useState('');
  const [quote, setQuote] = useState<DeliveryQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteMsg, setQuoteMsg] = useState('');
  const [quoteOff, setQuoteOff] = useState(false); // cálculo automático não configurado
  const [loadError, setLoadError] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [date, setDate] = useState('');
  const [ful, setFul] = useState<'entrega' | 'retirada'>('entrega');
  const [address, setAddress] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneConfirmed, setPhoneConfirmed] = useState(false);
  const [pay, setPay] = useState<'pix' | 'dinheiro'>('pix');
  const [payWhen, setPayWhen] = useState<'agora' | 'entrega'>('entrega');
  const [changeFor, setChangeFor] = useState('');
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; total: number; first: number } | null>(null);
  const [highlight, setHighlight] = useState<string[]>([]);

  useEffect(() => {
    document.title = 'Peça seus brownies · GB GOBÊ';
    supabase
      .rpc('get_site_menu')
      .then(({ data, error: e }) => {
        if (e || !data) return setLoadError(true);
        const d = data as {
          products: MenuProduct[];
          days: MenuDay[];
          pix?: Partial<AppSettings['pix']>;
          zones?: DeliveryZone[];
          combos?: MenuCombo[];
          combo_options?: { trad?: MenuProduct[]; rech?: MenuProduct[] };
        };
        const num = (p: MenuProduct) => ({ ...p, price: Number(p.price) });
        const combos = (d.combos ?? []).map((c) => ({ ...c, price: Number(c.price), normal: Number(c.normal), trad: Number(c.trad) || 0, rech: Number(c.rech) || 0 }));
        const comboOptions = { trad: (d.combo_options?.trad ?? []).map(num), rech: (d.combo_options?.rech ?? []).map(num) };
        const zones = (d.zones ?? []).map((z) => ({ name: String(z.name), fee: Number(z.fee) || 0 })).filter((z) => z.name);
        const products = d.products.map((p) => ({ ...p, price: Number(p.price) }));
        const pix = d.pix && d.pix.key ? { type: d.pix.type ?? 'telefone', key: d.pix.key, name: d.pix.name ?? 'GB GOBE', city: d.pix.city ?? 'TRAMANDAI' } : null;
        setMenu({ products, days: d.days, pix, zones, combos, comboOptions });

        // Combo escolhido no site da bio (?combo=casal-perfeito)
        const comboId = new URLSearchParams(window.location.search).get('combo');
        const c = combos.find((x) => x.id === comboId);
        if (c) {
          setCartCombos([newCartCombo(c, comboOptions)]);
          setTimeout(() => document.getElementById('combos')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
        }

        // Produto escolhido no site da bio (?item=nutella): já entra no carrinho ou fica em destaque
        const item = new URLSearchParams(window.location.search).get('item');
        if (item) {
          const key = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const term = key(item);
          const matches = products.filter((p) => key(p.name) === term || key(`${p.name}${p.flavor ?? ''}`) === term);
          if (matches.length === 1) setCart({ [matches[0].id]: 1 });
          if (matches.length) {
            setHighlight(matches.map((m) => m.id));
            setTimeout(() => document.getElementById(`produto-${matches[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
          }
        }
      });
  }, []);

  const items = useMemo(() => (menu?.products ?? []).filter((p) => cart[p.id] > 0).map((p) => ({ ...p, qty: cart[p.id] })), [menu, cart]);
  const zones = menu?.zones ?? [];
  const zoneInfo = zones.find((z) => z.name === zone);
  const fee = ful !== 'entrega' ? 0 : quote ? quote.fee : zoneInfo ? zoneInfo.fee : 0;
  const feeToCombine = ful === 'entrega' && !quote && (!zones.length || zone === 'Outro bairro' || (zoneInfo ? zoneInfo.fee <= 0 : false));

  const calcDelivery = async () => {
    if (address.trim().length < 4) return setQuoteMsg('Digite a rua e o número primeiro.');
    setQuoting(true);
    setQuoteMsg('');
    const r = await quoteDelivery(address, zone);
    setQuoting(false);
    if (r.ok) return setQuote(r.quote);
    setQuote(null);
    if (r.unavailable) {
      setQuoteOff(true);
      setQuoteMsg(zones.length ? 'Cálculo automático indisponível: vale a taxa do bairro.' : 'A taxa de entrega a gente combina pelo WhatsApp.');
    } else setQuoteMsg(r.error);
  };
  const opts = menu?.comboOptions ?? { trad: [], rech: [] };
  const priceOf = (id: string, kind: 'trad' | 'rech') => opts[kind].find((p) => p.id === id)?.price ?? opts[kind][0]?.price ?? 0;
  /** preço do combo + diferença de sabores mais caros */
  const comboPrice = (cc: CartCombo) => {
    const def = menu?.combos.find((c) => c.id === cc.id);
    if (!def) return 0;
    const base = (kind: 'trad' | 'rech') => (opts[kind][0]?.price ?? 0) * def[kind];
    const chosen = (kind: 'trad' | 'rech') => cc[kind].reduce((s, id) => s + priceOf(id, kind), 0);
    return Math.round((def.price + chosen('trad') - base('trad') + chosen('rech') - base('rech')) * 100) / 100;
  };
  const combosTotal = cartCombos.reduce((s, c) => s + comboPrice(c), 0);
  const combosCount = cartCombos.reduce((s, c) => s + c.trad.length + c.rech.length, 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0) + combosTotal;
  const total = subtotal + fee;
  const count = items.reduce((s, i) => s + i.qty, 0) + combosCount;

  const addCombo = (c: MenuCombo) => {
    setCartCombos((list) => [...list, newCartCombo(c, opts)]);
  };
  const pickComboFlavor = (key: string, kind: 'trad' | 'rech', index: number, productId: string) =>
    setCartCombos((list) => list.map((c) => (c.key === key ? { ...c, [kind]: c[kind].map((x, i) => (i === index ? productId : x)) } : c)));
  const comboLine = (cc: CartCombo) => {
    const def = menu?.combos.find((c) => c.id === cc.id);
    const label = (id: string, kind: 'trad' | 'rech') => {
      const p = opts[kind].find((x) => x.id === id);
      return p ? productLabel(p.name, p.flavor) : '';
    };
    return `${def?.name ?? 'Combo'} (${[...cc.trad.map((id) => label(id, 'trad')), ...cc.rech.map((id) => label(id, 'rech'))].join(' + ')})`;
  };

  const change = (id: string, d: number) => setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(50, (c[id] ?? 0) + d)) }));

  const summary = (code?: string) =>
    [
      `Olá, GB GOBÊ! 💕 ${code ? `Acabei de fazer o pedido #${code} pelo site:` : 'Quero fazer um pedido:'}`,
      '',
      ...cartCombos.map((c) => `• 🎁 ${comboLine(c)} · ${brl(comboPrice(c))}`),
      ...items.map((i) => `• ${i.qty}× ${productLabel(i.name, i.flavor)}`),
      '',
      done?.first ? `Desconto de primeira compra (5%): -${brl(done.first)}` : '',
      `Total: ${brl(done ? done.total : total)}`,
      date ? `${ful === 'retirada' ? 'Retirada' : 'Entrega'}: ${capFirst(fmtPattern(parseDay(date), "EEEE, dd/MM"))}` : '',
      ful === 'entrega' && address ? `Endereço: ${address}${zone ? ` · ${zone}` : ''}` : '',
      fee > 0 ? `Taxa de entrega: ${brl(fee)}${quote ? ` (${String(quote.km).replace('.', ',')} km)` : ''}` : '',
      payWhen === 'agora'
        ? 'Pagamento: Pix agora (segue o comprovante)'
        : `Pagamento: na ${ful === 'retirada' ? 'retirada' : 'entrega'}, ${pay === 'pix' ? 'Pix' : 'Dinheiro'}${pay === 'dinheiro' && changeFor ? ` (troco para R$ ${changeFor})` : ''}`,
      name ? `Nome: ${name}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const submit = async () => {
    setError(null);
    if (!count) return setError('Escolha pelo menos um brownie.');
    if (!date) return setError('Escolha o dia.');
    if (ful === 'entrega' && !address.trim()) return setError('Informe o endereço de entrega.');
    if (ful === 'entrega' && zones.length && !zone) return setError('Escolha o seu bairro.');
    if (name.trim().length < 2) return setError('Informe seu nome.');
    const ph = checkPhone(phone);
    if (!ph.ok) return setError(ph.error || 'Informe seu WhatsApp com DDD.');
    if (!phoneConfirmed) return setError('Confirme se o seu WhatsApp está certo (marque a caixinha embaixo do número).');
    setSending(true);
    const { data, error: e } = await supabase.rpc('submit_site_order', {
      p: {
        customer_name: name,
        phone: checkPhone(phone).digits,
        delivery_date: date,
        fulfillment: ful,
        address,
        zone: ful === 'entrega' ? zone : null,
        quoted_fee: ful === 'entrega' && quote ? quote.fee : null,
        quoted_km: ful === 'entrega' && quote ? quote.km : null,
        notes,
        payment_method: payWhen === 'agora' ? 'pix' : pay,
        pay_when: payWhen,
        change_for: pay === 'dinheiro' ? changeFor : '',
        items: items.map((i) => ({ product_id: i.id, quantity: i.qty })),
        combos: cartCombos.map((c) => ({ id: c.id, trad: c.trad, rech: c.rech })),
      },
    });
    setSending(false);
    if (e) return setError(e.message || 'Não foi possível enviar. Tente pelo WhatsApp.');
    const r = data as { code: string; total: number; first_discount?: number };
    setDone({ code: r.code, total: Number(r.total), first: Number(r.first_discount) || 0 });
    if (payWhen === 'agora' && menu?.pix) {
      const code = pixPayload({ pix: menu.pix, capacity: 0, zones: [], combos: [] }, Number(r.total), `GOBE${r.code}`);
      QRCode.toDataURL(code, { width: 520, margin: 1, color: { dark: '#581D29', light: '#FFFFFF' } })
        .then(setQr)
        .catch(() => setQr(null));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ------------------------------ confirmação ----------------------------- */
  if (done)
    return (
      <Shell>
        <div className="rounded-3xl bg-white p-7 text-center shadow-lift animate-scale-in">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          <h1 className="mt-3 font-display text-3xl font-semibold text-bordo">Pedido recebido!</h1>
          <p className="mt-1 text-sm text-bordo/60">Código do pedido</p>
          <p className="font-display text-2xl font-semibold tracking-widest text-cereja">#{done.code}</p>
          {payWhen === 'agora' && menu?.pix ? (
            <div className="mt-5 rounded-2xl bg-creme-50 p-4 ring-1 ring-bordo/10">
              <p className="text-sm font-bold text-bordo">Pague agora com Pix: {brl(done.total)}</p>
              {qr ? <img src={qr} alt="QR Code Pix" className="mx-auto mt-3 w-52 rounded-xl" /> : <div className="mx-auto mt-3 h-52 w-52 animate-pulse rounded-xl bg-creme" />}
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(pixPayload({ pix: menu.pix as AppSettings['pix'], capacity: 0, zones: [], combos: [] }, done.total, `GOBE${done.code}`));
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-bordo py-3 text-sm font-bold text-creme"
              >
                <Copy className="h-4 w-4" /> {copied ? 'Copiado! Cole no app do banco' : 'Copiar Pix copia e cola'}
              </button>
              <p className="mt-2 text-xs text-bordo/55">
                {feeToCombine ? 'A taxa de entrega combinamos pelo WhatsApp. ' : ''}Depois de pagar, envie o comprovante abaixo.
              </p>
            </div>
          ) : (
            <p className="mx-auto mt-4 max-w-xs text-sm text-bordo/70">
              Total de <b>{brl(done.total)}</b>, pago na {ful === 'retirada' ? 'retirada' : 'entrega'}
              {payWhen === 'agora' ? '' : ` (${pay === 'pix' ? 'Pix' : 'dinheiro'})`}. Vamos confirmar com você pelo WhatsApp
              {feeToCombine ? ', junto com a taxa de entrega' : ''}.
            </p>
          )}
          <a
            href={wa(summary(done.code))}
            target="_blank"
            rel="noreferrer"
            className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 font-bold text-white shadow-lift transition active:scale-[.98]"
          >
            <MessageCircle className="h-5 w-5" /> {payWhen === 'agora' ? 'Enviar comprovante no WhatsApp' : 'Enviar resumo no WhatsApp'}
          </a>
          {done.first > 0 && (
            <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
              🎉 Você ganhou {brl(done.first)} de desconto de primeira compra! Já está no total de {brl(done.total)}.
            </p>
          )}
          <div className="mt-3">
            <GroupInvite />
          </div>
          <button
            onClick={() => {
              setDone(null);
              setCart({});
              setCartCombos([]);
              setNotes('');
              setQr(null);
              setCopied(false);
            }}
            className="mt-3 text-sm font-semibold text-cereja"
          >
            Fazer outro pedido
          </button>
        </div>
      </Shell>
    );

  /* -------------------------------- cardápio ------------------------------ */
  return (
    <Shell>
      <div className="text-center">
        <h1 className="font-display text-3xl font-semibold text-bordo">Faça seu pedido</h1>
        <p className="mt-1 text-sm text-bordo/60">Brownies artesanais feitos sob encomenda, com 1 dia de antecedência.</p>
        <a
          href={wa('Olá, GB GOBÊ! 💕 Quero fazer um pedido.')}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-emerald-700 shadow-soft ring-1 ring-emerald-100"
        >
          <MessageCircle className="h-4 w-4" /> Prefiro pedir pelo WhatsApp
        </a>
      </div>

      {loadError ? (
        <div className="mt-8 rounded-3xl bg-white p-6 text-center text-sm text-bordo/70 shadow-soft">
          Não foi possível carregar o cardápio agora.{' '}
          <a href={wa('Olá, GB GOBÊ! 💕 Quero fazer um pedido.')} className="font-semibold text-emerald-700 underline">
            Peça pelo WhatsApp
          </a>
          .
        </div>
      ) : !menu ? (
        <div className="mt-16 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-cereja" />
        </div>
      ) : (
        <div className="mt-6 space-y-6 pb-32">
          {/* Produtos */}
          <div className="rounded-2xl bg-cereja px-4 py-3 text-center text-sm font-semibold text-white shadow-sm">
            🎉 Primeira compra pelo site? Ganhe <b>5% de desconto</b>!
            <span className="block text-xs font-normal text-white/85">Aplicado sozinho ao enviar o pedido · 1 vez por número de WhatsApp</span>
          </div>

          <Block title="1. Escolha seus brownies">
            {menu.combos.length > 0 && (
              <div id="combos" className="mb-4 scroll-mt-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-cereja">🎁 Combos com preço especial</p>
                {menu.combos.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-bordo/5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-bordo">{c.name}</p>
                      <p className="text-xs text-bordo/55">{comboText(c)}</p>
                      <p className="text-sm">
                        {c.normal > c.price && <s className="mr-1.5 text-bordo/40">{brl(c.normal)}</s>}
                        <b className="text-cereja">{brl(c.price)}</b>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addCombo(c)}
                      className="shrink-0 rounded-full bg-cereja px-4 py-2 text-sm font-bold text-white shadow-sm active:scale-95"
                    >
                      Adicionar
                    </button>
                  </div>
                ))}
                {cartCombos.map((cc) => {
                  const def = menu.combos.find((c) => c.id === cc.id);
                  if (!def) return null;
                  return (
                    <div key={cc.key} className="rounded-2xl bg-rosa-50 p-3 ring-2 ring-cereja/40">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-bordo">✓ {def.name}</p>
                        <div className="flex items-center gap-2">
                          <b className="text-cereja">{brl(comboPrice(cc))}</b>
                          <button
                            type="button"
                            onClick={() => setCartCombos((list) => list.filter((x) => x.key !== cc.key))}
                            className="grid h-8 w-8 place-items-center rounded-full bg-white text-bordo/60 ring-1 ring-bordo/10"
                            aria-label="Tirar combo"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {(['trad', 'rech'] as const).map((kind) =>
                        opts[kind].length > 1
                          ? cc[kind].map((pid, i) => (
                              <select
                                key={`${kind}-${i}`}
                                value={pid}
                                onChange={(e) => pickComboFlavor(cc.key, kind, i, e.target.value)}
                                className="mt-2 w-full rounded-xl border-0 bg-white px-3 py-2.5 text-sm text-bordo ring-1 ring-bordo/10"
                              >
                                {opts[kind].map((o) => (
                                  <option key={o.id} value={o.id}>
                                    {kind === 'rech' ? `Recheadíssimo ${i + 1}: ` : `Tradicional ${i + 1}: `}
                                    {o.flavor || o.name}
                                    {o.price > opts[kind][0].price ? ` (+${brl(o.price - opts[kind][0].price)})` : ''}
                                  </option>
                                ))}
                              </select>
                            ))
                          : null,
                      )}
                    </div>
                  );
                })}
                <p className="pt-2 text-xs font-bold uppercase tracking-wider text-bordo/50">Ou escolha avulso</p>
              </div>
            )}
            <div className="space-y-2">
              {menu.products.map((p) => {
                const q = cart[p.id] ?? 0;
                return (
                  <div
                    key={p.id}
                    id={`produto-${p.id}`}
                    className={cx(
                      'flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 transition',
                      q ? 'ring-2 ring-cereja/50' : highlight.includes(p.id) ? 'ring-2 ring-rosa-500' : 'ring-bordo/5',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-bordo">{productLabel(p.name, p.flavor)}</p>
                      <p className="text-sm font-bold text-cereja">{brl(p.price)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {q > 0 && (
                        <>
                          <RoundBtn onClick={() => change(p.id, -1)} label="Menos">
                            <Minus className="h-4 w-4" />
                          </RoundBtn>
                          <span className="w-7 text-center font-bold text-bordo">{q}</span>
                        </>
                      )}
                      <RoundBtn onClick={() => change(p.id, 1)} label="Mais" primary>
                        <Plus className="h-4 w-4" />
                      </RoundBtn>
                    </div>
                  </div>
                );
              })}
            </div>
          </Block>

          {/* Dia */}
          <Block title="2. Para quando?">
            <div className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {menu.days.map((d) => {
                const dt = parseDay(d.date);
                const active = date === d.date;
                return (
                  <button
                    key={d.date}
                    disabled={d.full}
                    onClick={() => setDate(d.date)}
                    className={cx(
                      'min-w-[68px] rounded-2xl px-2 py-2 text-center transition',
                      active ? 'bg-bordo text-creme shadow-lift' : 'bg-white text-bordo ring-1 ring-bordo/5',
                      d.full && 'opacity-40',
                    )}
                  >
                    <span className="block text-xs font-semibold capitalize">{fmtPattern(dt, 'EEE').replace('.', '')}</span>
                    <span className="block font-display text-xl font-semibold">{fmtPattern(dt, 'dd')}</span>
                    <span className={cx('block text-[10px]', active ? 'text-creme/60' : 'text-bordo/45')}>{d.full ? 'lotado' : fmtPattern(dt, 'MMM')}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(['entrega', 'retirada'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFul(f)}
                  className={cx('rounded-2xl py-3 text-sm font-semibold transition', ful === f ? 'bg-cereja text-white' : 'bg-white text-bordo ring-1 ring-bordo/5')}
                >
                  {f === 'entrega' ? '🚗 Entrega' : '🏠 Retirada'}
                </button>
              ))}
            </div>
            {ful === 'entrega' && zones.length > 0 && (
              <select
                value={zone}
                onChange={(e) => {
                  setZone(e.target.value);
                  setQuote(null);
                  setQuoteMsg('');
                }}
                className={cx(
                  'mt-2 w-full cursor-pointer rounded-2xl border-0 bg-white px-4 py-3 text-base ring-1 ring-bordo/10 focus:outline-none focus:ring-2 focus:ring-cereja/50',
                  zone ? 'text-bordo' : 'text-bordo/40',
                )}
              >
                <option value="">Escolha o seu bairro…</option>
                {zones.map((z) => (
                  <option key={z.name} value={z.name}>
                    {z.name} · {z.fee > 0 ? `taxa ${brl(z.fee)}` : 'taxa a combinar'}
                  </option>
                ))}
                <option value="Outro bairro">Outro bairro · combinar pelo WhatsApp</option>
              </select>
            )}
            {ful === 'entrega' && (
              <PublicInput
                value={address}
                onChange={(v) => {
                  setAddress(v);
                  setQuote(null);
                }}
                placeholder={zones.length ? 'Rua e número' : 'Endereço (rua, número, bairro)'}
                className="mt-2"
              />
            )}
            {ful === 'entrega' && !quoteOff && (
              <button
                type="button"
                onClick={calcDelivery}
                disabled={quoting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-bordo px-4 py-3 text-sm font-bold text-white transition active:scale-[.99] disabled:opacity-60"
              >
                {quoting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bike className="h-4 w-4" />}
                {quoting ? 'Calculando…' : quote ? 'Calcular de novo' : 'Calcular entrega'}
              </button>
            )}
            {ful === 'entrega' && quote && (
              <p className="mt-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
                🛵 Entrega: <b>{brl(quote.fee)}</b> · {String(quote.km).replace('.', ',')} km da GOBÊ
              </p>
            )}
            {ful === 'entrega' && quoteMsg && <p className="mt-2 px-1 text-xs font-semibold text-cereja">{quoteMsg}</p>}
          </Block>

          {/* Dados */}
          <Block title="3. Seus dados">
            <div className="space-y-2">
              <PublicInput value={name} onChange={setName} placeholder="Seu nome" autoComplete="name" />
              <PublicInput
                value={phone}
                onChange={(v) => {
                  setPhone(v);
                  setPhoneConfirmed(false);
                }}
                onBlur={() => {
                  const ph = checkPhone(phone);
                  if (ph.ok) setPhone(ph.pretty);
                }}
                placeholder="WhatsApp com DDD"
                inputMode="tel"
                autoComplete="tel"
              />
              <PhoneFeedback phone={phone} confirmed={phoneConfirmed} onConfirm={setPhoneConfirmed} />
              <p className="px-1 pt-2 text-sm font-semibold text-bordo">Como prefere pagar?</p>
              <div className="grid grid-cols-2 gap-2">
                {(menu.pix ? (['agora', 'entrega'] as const) : (['entrega'] as const)).map((w) => (
                  <button
                    key={w}
                    onClick={() => setPayWhen(w)}
                    className={cx(
                      'rounded-2xl px-2 py-3 text-sm font-semibold leading-tight transition',
                      payWhen === w ? 'bg-bordo text-creme' : 'bg-white text-bordo ring-1 ring-bordo/5',
                      !menu.pix && 'col-span-2',
                    )}
                  >
                    {w === 'agora' ? 'Pagar agora com Pix' : `Pagar na ${ful === 'retirada' ? 'retirada' : 'entrega'}`}
                  </button>
                ))}
              </div>
              {payWhen === 'entrega' && (
                <div className="grid grid-cols-2 gap-2">
                  {(['pix', 'dinheiro'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setPay(m)}
                      className={cx('rounded-2xl py-2.5 text-sm font-semibold transition', pay === m ? 'bg-cereja text-white' : 'bg-white text-bordo ring-1 ring-bordo/5')}
                    >
                      {m === 'pix' ? 'Pix' : 'Dinheiro'}
                    </button>
                  ))}
                </div>
              )}
              {payWhen === 'entrega' && pay === 'dinheiro' && (
                <PublicInput value={changeFor} onChange={setChangeFor} placeholder="Troco para quanto? (opcional)" inputMode="decimal" />
              )}
              {payWhen === 'agora' && <p className="px-1 text-xs text-bordo/55">O QR Code e o Pix copia e cola aparecem assim que você enviar o pedido.</p>}
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observações (opcional): presente, cartão, horário…"
                className="min-h-[80px] w-full rounded-2xl border-0 bg-white px-4 py-3 text-base text-bordo ring-1 ring-bordo/10 placeholder:text-bordo/35 focus:outline-none focus:ring-2 focus:ring-cereja/50"
              />
            </div>
          </Block>

          <GroupInvite />

          {error && <p className="rounded-2xl bg-red-50 p-3 text-center text-sm font-semibold text-red-700 ring-1 ring-red-100">{error}</p>}
        </div>
      )}

      {menu && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-bordo/10 bg-white/95 p-4 backdrop-blur-md" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
          <div className="mx-auto flex max-w-md items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-bordo/50">{count ? `${count} brownie${count > 1 ? 's' : ''}` : 'Nenhum item'}</p>
              <p className="font-display text-xl font-semibold text-bordo">{brl(total)}</p>
              {fee > 0 && <p className="text-[11px] text-bordo/50">com entrega de {brl(fee)}</p>}
            </div>
            <button
              onClick={submit}
              disabled={sending}
              className="flex items-center gap-2 rounded-2xl bg-cereja px-5 py-3.5 font-bold text-white shadow-lift transition active:scale-[.98] disabled:opacity-60"
            >
              {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShoppingBag className="h-5 w-5" />}
              Finalizar pedido
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-creme">
      <div className="mx-auto max-w-md px-4 pt-6">
        <div className="mb-6 flex justify-center">
          <Logo className="h-12 w-12" />
        </div>
        {children}
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 font-display text-lg font-semibold text-bordo">{title}</h2>
      {children}
    </section>
  );
}

function RoundBtn({ children, onClick, label, primary }: { children: ReactNode; onClick: () => void; label: string; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cx(
        'flex h-9 w-9 items-center justify-center rounded-full transition active:scale-90',
        primary ? 'bg-cereja text-white' : 'bg-creme text-bordo ring-1 ring-bordo/10',
      )}
    >
      {children}
    </button>
  );
}

function PublicInput({
  value,
  onChange,
  className,
  ...p
}: { value: string; onChange: (v: string) => void; className?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <input
      {...p}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cx(
        'w-full rounded-2xl border-0 bg-white px-4 py-3 text-base text-bordo ring-1 ring-bordo/10 placeholder:text-bordo/35 focus:outline-none focus:ring-2 focus:ring-cereja/50',
        className,
      )}
    />
  );
}

/** Confere o WhatsApp do cliente e pede para ele confirmar que está certo */
function PhoneFeedback({ phone, confirmed, onConfirm }: { phone: string; confirmed: boolean; onConfirm: (v: boolean) => void }) {
  const ph = checkPhone(phone);
  if (!ph.ok) return ph.error ? <p className="mt-1.5 px-1 text-xs font-semibold text-cereja">{ph.error}</p> : null;
  return (
    <label
      className={cx(
        'mt-2 flex cursor-pointer items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm ring-1 transition',
        confirmed ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-900 ring-amber-200',
      )}
    >
      <input type="checkbox" checked={confirmed} onChange={(e) => onConfirm(e.target.checked)} className="h-5 w-5 accent-emerald-600" />
      <span>
        Meu WhatsApp é <b>{ph.pretty}</b> — está certo
      </span>
    </label>
  );
}

/** "2 tradicionais + 1 recheadíssimo" */
function comboText(c: { trad: number; rech: number }) {
  const parts: string[] = [];
  if (c.trad) parts.push(`${c.trad} ${c.trad > 1 ? 'tradicionais' : 'tradicional'}`);
  if (c.rech) parts.push(`${c.rech} ${c.rech > 1 ? 'recheadíssimos' : 'recheadíssimo'}`);
  return parts.join(' + ');
}

/** Combo novo no carrinho, já com o sabor mais em conta em cada brownie */
function newCartCombo(c: { id: string; trad: number; rech: number }, opts: { trad: { id: string }[]; rech: { id: string }[] }): CartCombo {
  return {
    key: `${c.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    id: c.id,
    trad: Array.from({ length: c.trad }, () => opts.trad[0]?.id ?? ''),
    rech: Array.from({ length: c.rech }, () => opts.rech[0]?.id ?? ''),
  };
}

/** Convite para o grupo de clientes no WhatsApp */
function GroupInvite() {
  return (
    <a
      href={WHATSAPP_GROUP}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-emerald-200 transition active:scale-[.98]"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
        <Users className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-bordo">Entre no grupo da GOBÊ</span>
        <span className="block text-xs text-bordo/55">Novidades, combos e promoções em primeira mão 🍫</span>
      </span>
      <span className="shrink-0 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white">Entrar</span>
    </a>
  );
}
