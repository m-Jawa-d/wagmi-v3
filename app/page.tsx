'use client'

import { useState } from 'react'
import {
  useConnection,
  useConnect,
  useConnectors,
  useDisconnect,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi'
import { formatUnits, parseUnits } from 'viem'
import { TOKEN_ADDRESS, erc20Abi } from './wagmi.config'

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <div className="max-w-2xl mx-auto px-6 py-16 flex flex-col gap-10">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Wallet Demo</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Sepolia · {TOKEN_ADDRESS.slice(0, 6)}…{TOKEN_ADDRESS.slice(-4)}
          </p>
        </header>

        <WalletSection />
        <TokenSection />
        <TransferSection />
      </div>
    </div>
  )
}

/* ─── Wallet connect / disconnect ─────────────────────────────────────────── */

function WalletSection() {
  const { address, isConnected, chain } = useConnection()
  const connectors = useConnectors()
  const { mutate: connect, isPending, error } = useConnect()
  const { mutate: disconnect } = useDisconnect()

  if (isConnected) {
    return (
      <section className="rounded-xl border border-zinc-800 p-6 flex flex-col gap-4">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">
          Connected
        </h2>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-mono text-sm break-all">{address}</p>
            <p className="text-xs text-zinc-500 mt-1">
              {chain?.name ?? 'Unknown network'}
            </p>
          </div>
          <button
            onClick={() => disconnect()}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm transition-colors shrink-0"
          >
            Disconnect
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-xl border border-zinc-800 p-6 flex flex-col gap-4">
      <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">
        Connect Wallet
      </h2>
      <div className="flex flex-col gap-2">
        {connectors.map((connector) => (
          <button
            key={connector.id}
            onClick={() => connect({ connector })}
            disabled={isPending}
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-sm transition-colors text-left"
          >
            {connector.icon && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={connector.icon} alt="" className="w-5 h-5 rounded" />
            )}
            {connector.name}
          </button>
        ))}
      </div>
      {error && (
        <p className="text-red-400 text-xs">{error.message}</p>
      )}
    </section>
  )
}

/* ─── Token info (reads) ──────────────────────────────────────────────────── */

function TokenSection() {
  const { address, isConnected } = useConnection()

  const { data: name } = useReadContract({
    abi: erc20Abi,
    address: TOKEN_ADDRESS,
    functionName: 'name',
  })

  const { data: symbol } = useReadContract({
    abi: erc20Abi,
    address: TOKEN_ADDRESS,
    functionName: 'symbol',
  })

  const { data: decimals } = useReadContract({
    abi: erc20Abi,
    address: TOKEN_ADDRESS,
    functionName: 'decimals',
  })

  const { data: totalSupply } = useReadContract({
    abi: erc20Abi,
    address: TOKEN_ADDRESS,
    functionName: 'totalSupply',
  })

  const { data: balance, refetch: refetchBalance } = useReadContract({
    abi: erc20Abi,
    address: TOKEN_ADDRESS,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const fmt = (val: bigint | undefined) =>
    val !== undefined && decimals !== undefined
      ? formatUnits(val, decimals)
      : '…'

  return (
    <section className="rounded-xl border border-zinc-800 p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">
          Token Info
        </h2>
        {isConnected && (
          <button
            onClick={() => refetchBalance()}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Refresh
          </button>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Row label="Name" value={name ?? '…'} />
        <Row label="Symbol" value={symbol ?? '…'} />
        <Row label="Decimals" value={decimals?.toString() ?? '…'} />
        <Row label="Total Supply" value={`${fmt(totalSupply)} ${symbol ?? ''}`} />
        {isConnected && (
          <Row
            label="Your Balance"
            value={`${fmt(balance)} ${symbol ?? ''}`}
            full
          />
        )}
      </dl>
    </section>
  )
}

function Row({
  label,
  value,
  full,
}: {
  label: string
  value: string
  full?: boolean
}) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <dt className="text-zinc-500 text-xs mb-0.5">{label}</dt>
      <dd className="font-mono truncate">{value}</dd>
    </div>
  )
}

/* ─── Transfer (write) ────────────────────────────────────────────────────── */

function TransferSection() {
  const { isConnected } = useConnection()
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')

  const { data: decimals } = useReadContract({
    abi: erc20Abi,
    address: TOKEN_ADDRESS,
    functionName: 'decimals',
  })

  const { mutate, data: txHash, isPending, error, reset } = useWriteContract()

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash: txHash })

  function handleTransfer() {
    if (!to || !amount || decimals === undefined) return
    mutate({
      abi: erc20Abi,
      address: TOKEN_ADDRESS,
      functionName: 'transfer',
      args: [to as `0x${string}`, parseUnits(amount, decimals)],
    })
  }

  if (!isConnected) {
    return (
      <section className="rounded-xl border border-zinc-800 p-6">
        <p className="text-zinc-500 text-sm">Connect your wallet to transfer tokens.</p>
      </section>
    )
  }

  return (
    <section className="rounded-xl border border-zinc-800 p-6 flex flex-col gap-4">
      <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">
        Transfer Tokens
      </h2>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-zinc-500">Recipient address</span>
          <input
            type="text"
            placeholder="0x…"
            value={to}
            onChange={(e) => { setTo(e.target.value); reset() }}
            className="bg-zinc-800 rounded-lg px-4 py-2.5 font-mono text-sm outline-none focus:ring-1 focus:ring-zinc-600 placeholder:text-zinc-600"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-zinc-500">Amount</span>
          <input
            type="number"
            placeholder="0.0"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); reset() }}
            className="bg-zinc-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-zinc-600 placeholder:text-zinc-600"
          />
        </label>
      </div>

      <button
        onClick={handleTransfer}
        disabled={isPending || isConfirming || !to || !amount}
        className="px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
      >
        {isPending
          ? 'Confirm in wallet…'
          : isConfirming
          ? 'Waiting for confirmation…'
          : 'Transfer'}
      </button>

      {isConfirmed && txHash && (
        <p className="text-green-400 text-xs break-all">
          ✓ Confirmed:{' '}
          <a
            href={`https://sepolia.etherscan.io/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            {txHash}
          </a>
        </p>
      )}

      {error && (
        <p className="text-red-400 text-xs break-all">{error.message}</p>
      )}
    </section>
  )
}
