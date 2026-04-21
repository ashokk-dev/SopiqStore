import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon, trend, trendUp }) => {
  return (
    <div className="bg-white border-2 border-[#0f3d3e]/5 rounded-2xl p-6 transition-all hover:border-[#c5a065]/30 hover:shadow-xl group">
      <div className="flex items-center justify-between mb-4">
        <div className="p-2.5 bg-[#0f3d3e]/5 text-[#0f3d3e] rounded-xl group-hover:bg-[#0f3d3e] group-hover:text-white transition-colors">
          {icon}
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${trendUp ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {trend}
          </div>
        )}
      </div>
      <div>
        <p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-1">{title}</p>
        <h3 className="text-3xl font-black text-[#0f3d3e] tracking-tight">{value}</h3>
        <div className="mt-4 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
           <div className={`h-full rounded-full ${trendUp ? 'bg-green-500' : 'bg-[#c5a065]'} opacity-30`} style={{ width: '60%' }}></div>
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
