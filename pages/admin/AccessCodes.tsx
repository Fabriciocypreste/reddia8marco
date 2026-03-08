import React, { useState, useEffect } from 'react';
import { Plus, Copy, Trash2, Power, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import {
  generateAccessCode,
  getAllAccessCodes,
  deactivateAccessCode,
  deleteAccessCode,
  AccessCode,
} from '@/services/supabaseService';

export default function AccessCodes() {
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [formType, setFormType] = useState<'trial' | 'full' | 'reseller'>('trial');
  const [formDuration, setFormDuration] = useState(7);
  const [formMaxUses, setFormMaxUses] = useState<number | null>(null);
  const [formNotes, setFormNotes] = useState('');

  useEffect(() => {
    loadCodes();
  }, []);

  const loadCodes = async () => {
    setLoading(true);
    const data = await getAllAccessCodes();
    setCodes(data);
    setLoading(false);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    console.log('🔄 Gerando código com parâmetros:', {
      type: formType,
      duration_days: formDuration,
      max_uses: formMaxUses,
      metadata: { notes: formNotes },
    });

    const { code, error } = await generateAccessCode({
      type: formType,
      duration_days: formDuration,
      max_uses: formMaxUses,
      metadata: { notes: formNotes },
    });

    console.log('📋 Resultado:', { code, error });

    if (error) {
      console.error('❌ Erro ao gerar código:', error);
      alert(`Erro ao gerar código:\n${error}\n\nVerifique o console (F12) para mais detalhes.`);
    } else if (code) {
      console.log('✅ Código gerado com sucesso:', code);
      setCodes((prev) => [code, ...prev]);
      setShowForm(false);
      // Reset form
      setFormType('trial');
      setFormDuration(7);
      setFormMaxUses(null);
      setFormNotes('');
      // Copy to clipboard
      navigator.clipboard.writeText(code.code);
      alert(`✅ Código ${code.code} gerado e copiado para área de transferência!`);
    } else {
      console.error('⚠️ Nenhum código retornado e nenhum erro');
      alert('Erro: Nenhum código foi gerado. Verifique o console (F12).');
    }
    setGenerating(false);
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    alert(`Código ${code} copiado!`);
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('Desativar este código?')) return;
    const success = await deactivateAccessCode(id);
    if (success) {
      setCodes((prev) => prev.map((c) => (c.id === id ? { ...c, is_active: false } : c)));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deletar este código permanentemente?')) return;
    const success = await deleteAccessCode(id);
    if (success) {
      setCodes((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'trial':
        return 'bg-blue-600/20 text-blue-400 border-blue-500/30';
      case 'full':
        return 'bg-green-600/20 text-green-400 border-green-500/30';
      case 'reseller':
        return 'bg-purple-600/20 text-purple-400 border-purple-500/30';
      default:
        return 'bg-gray-600/20 text-gray-400 border-gray-500/30';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'trial':
        return 'Teste';
      case 'full':
        return 'Completo';
      case 'reseller':
        return 'Revenda';
      default:
        return type;
    }
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-black tracking-tight mb-2">Códigos de Acesso</h1>
            <p className="text-white/40 text-sm">Gere códigos para login sem senha (trial/teste)</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadCodes}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-2"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Atualizar
            </button>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-6 py-2 rounded-xl bg-[#E50914] hover:bg-[#E50914]/90 font-bold transition-colors flex items-center gap-2"
            >
              <Plus size={18} />
              Gerar Código
            </button>
          </div>
        </div>

        {/* Form */}
        {showForm && (
          <div className="mb-8 p-6 rounded-2xl bg-white/5 border border-white/10">
            <h3 className="text-xl font-bold mb-4">Novo Código de Acesso</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-bold text-white/60 mb-2">Tipo</label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#E50914] outline-none"
                >
                  <option value="trial">Teste (Trial)</option>
                  <option value="full">Completo</option>
                  <option value="reseller">Revenda</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-white/60 mb-2">Duração (dias)</label>
                <input
                  type="number"
                  value={formDuration}
                  onChange={(e) => setFormDuration(parseInt(e.target.value) || 7)}
                  min={1}
                  className="w-full px-4 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#E50914] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-white/60 mb-2">
                  Máximo de Usos (deixe vazio para ilimitado)
                </label>
                <input
                  type="number"
                  value={formMaxUses || ''}
                  onChange={(e) => setFormMaxUses(e.target.value ? parseInt(e.target.value) : null)}
                  min={1}
                  placeholder="Ilimitado"
                  className="w-full px-4 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#E50914] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-white/60 mb-2">Notas (opcional)</label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex: Cliente teste, campanha X"
                  className="w-full px-4 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#E50914] outline-none"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="px-6 py-2 rounded-xl bg-[#E50914] hover:bg-[#E50914]/90 font-bold transition-colors disabled:opacity-50"
              >
                {generating ? 'Gerando...' : 'Gerar Código'}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="px-6 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="text-white/40 text-xs font-bold uppercase tracking-wider mb-1">Total</p>
            <p className="text-3xl font-black">{codes.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-green-600/10 border border-green-500/30">
            <p className="text-green-400/60 text-xs font-bold uppercase tracking-wider mb-1">Ativos</p>
            <p className="text-3xl font-black text-green-400">
              {codes.filter((c) => c.is_active && !isExpired(c.expires_at)).length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-blue-600/10 border border-blue-500/30">
            <p className="text-blue-400/60 text-xs font-bold uppercase tracking-wider mb-1">Usos Totais</p>
            <p className="text-3xl font-black text-blue-400">
              {codes.reduce((sum, c) => sum + c.current_uses, 0)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-red-600/10 border border-red-500/30">
            <p className="text-red-400/60 text-xs font-bold uppercase tracking-wider mb-1">Expirados</p>
            <p className="text-3xl font-black text-red-400">
              {codes.filter((c) => isExpired(c.expires_at)).length}
            </p>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-12">
            <RefreshCw size={32} className="animate-spin mx-auto text-white/20 mb-4" />
            <p className="text-white/30">Carregando códigos...</p>
          </div>
        ) : codes.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl">
            <p className="text-white/30 mb-4">Nenhum código gerado ainda</p>
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-2 rounded-xl bg-[#E50914] hover:bg-[#E50914]/90 font-bold transition-colors"
            >
              Gerar Primeiro Código
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Código
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Tipo
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Duração
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Usos
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Expira em
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-white/40">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {codes.map((code) => {
                  const expired = isExpired(code.expires_at);
                  const active = code.is_active && !expired;
                  return (
                    <tr key={code.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <code className="text-lg font-mono font-bold tracking-wider">{code.code}</code>
                          <button
                            onClick={() => handleCopy(code.code)}
                            className="p-1 hover:bg-white/10 rounded transition-colors"
                            title="Copiar"
                          >
                            <Copy size={14} />
                          </button>
                        </div>
                        {code.metadata?.notes && (
                          <p className="text-xs text-white/30 mt-1">{code.metadata.notes}</p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-md border ${getTypeColor(
                            code.type
                          )}`}
                        >
                          {getTypeLabel(code.type)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">{code.duration_days} dias</td>
                      <td className="px-6 py-4 text-sm">
                        {code.current_uses}
                        {code.max_uses && ` / ${code.max_uses}`}
                      </td>
                      <td className="px-6 py-4 text-sm text-white/60">
                        {code.expires_at
                          ? new Date(code.expires_at).toLocaleDateString('pt-BR')
                          : 'Nunca'}
                      </td>
                      <td className="px-6 py-4">
                        {active ? (
                          <span className="flex items-center gap-1 text-green-400 text-xs font-bold">
                            <CheckCircle size={14} />
                            Ativo
                          </span>
                        ) : expired ? (
                          <span className="flex items-center gap-1 text-red-400 text-xs font-bold">
                            <XCircle size={14} />
                            Expirado
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-gray-400 text-xs font-bold">
                            <Power size={14} />
                            Inativo
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {active && (
                            <button
                              onClick={() => handleDeactivate(code.id)}
                              className="p-2 hover:bg-yellow-600/20 rounded transition-colors"
                              title="Desativar"
                            >
                              <Power size={16} className="text-yellow-400" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(code.id)}
                            className="p-2 hover:bg-red-600/20 rounded transition-colors"
                            title="Deletar"
                          >
                            <Trash2 size={16} className="text-red-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
