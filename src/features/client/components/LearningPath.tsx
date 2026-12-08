import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/utils/cn';

export interface LearningPathStage {
  step: number;
  title: string;
  description: string;
  to: string;
  status: 'completed' | 'in_progress' | 'upcoming';
  meta: string;
}

export function LearningPath({ stages }: { stages: LearningPathStage[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {stages.map((stage) => (
        <Link
          key={stage.step}
          to={stage.to}
          className={cn(
            'group rounded-[10px] border p-5 bg-white transition-colors flex flex-col justify-between gap-4',
            stage.status === 'completed'
              ? 'border-[#A7F3D0] bg-[#ECFDF5]/20 hover:border-[#00B48A]'
              : stage.status === 'in_progress'
                ? 'border-[#0A0A0A] hover:border-[#1C1C1E]'
                : 'border-[#E5E5E5] hover:border-[#A8A8AA]'
          )}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[12px] font-semibold text-[#5A5A5C]">
                Giai đoạn 0{stage.step}
              </span>
              {stage.status === 'completed' ? (
                <CheckCircle2 className="h-4 w-4 text-[#1BA673]" />
              ) : stage.status === 'in_progress' ? (
                <span className="h-2.5 w-2.5 rounded-full bg-[#00D4A4]" />
              ) : (
                <Circle className="h-4 w-4 text-[#D4D4D8]" />
              )}
            </div>
            <h3 className="text-[15px] font-semibold text-[#0A0A0A] group-hover:underline">
              {stage.title}
            </h3>
            <p className="text-[13px] text-[#5A5A5C] mt-1.5 leading-relaxed">
              {stage.description}
            </p>
          </div>
          <div className="flex items-center justify-between text-[12px] pt-3 border-t border-[#EDEDED] text-[#5A5A5C]">
            <span>{stage.meta}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#0A0A0A] group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>
      ))}
    </div>
  );
}
