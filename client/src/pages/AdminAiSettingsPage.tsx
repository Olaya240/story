import { useState } from "react";
import { Bot, Cpu, Key, Sliders, Sparkles } from "lucide-react";

export default function AdminAiSettingsPage() {
  const [model, setModel] = useState("gpt-4o-mini");
  const [temp, setTemp] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1000);
  const [autoRecs, setAutoRecs] = useState(true);

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider">Super Admin • Intelligence</p>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">AI Assistant Configuration</h1>
          <p className="text-sm text-gray-500 mt-1">
            Govern artificial intelligence parameters, context guardrails, token consumption limits, and model routing.
          </p>
        </div>

        <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition-colors shadow-sm self-start sm:self-auto">
          <Sparkles className="w-4 h-4 text-[#C9A227]" />
          Save AI Parameters
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-6">
          <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Model Routing & Engine</h3>
              <p className="text-xs text-gray-400">Select active LLM engine powering Executive AI Assistant</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">Active LLM Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-bold text-gray-900 outline-none focus:border-[#C9A227]"
              >
                <option value="gpt-4o-mini">GPT-4o Mini (High Speed, Optimized Cost)</option>
                <option value="gpt-4o">GPT-4o (Reasoning & Complex HR Synthesis)</option>
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Editorial Luxury Tone)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-gray-700">Creativity / Temperature</label>
                <span className="text-xs font-mono font-bold text-[#C9A227]">{temp}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={temp}
                onChange={(e) => setTemp(Number(e.target.value))}
                className="w-full accent-[#C9A227] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-semibold mt-1">
                <span>Deterministic (0.0)</span>
                <span>Balanced (0.7)</span>
                <span>Creative (1.0)</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">Max Response Tokens</label>
              <input
                type="number"
                value={maxTokens}
                onChange={(e) => setMaxTokens(Number(e.target.value))}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-mono font-bold text-gray-900 outline-none focus:border-[#C9A227]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <h3 className="font-bold text-gray-900 text-base">Guardrails & Safety</h3>
          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50/50 cursor-pointer">
              <span className="font-bold text-gray-800">Auto Training Recs</span>
              <input
                type="checkbox"
                checked={autoRecs}
                onChange={(e) => setAutoRecs(e.target.checked)}
                className="accent-[#C9A227] size-4"
              />
            </label>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed font-medium">
              ✓ RBAC Strict Guardrails enabled: Non-admin roles are restricted from querying raw salary bands or anonymous survey identities.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
