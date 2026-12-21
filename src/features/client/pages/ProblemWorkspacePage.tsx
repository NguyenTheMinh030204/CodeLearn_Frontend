import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { ProblemCodingWorkspace } from '@/features/client/components/ProblemCodingWorkspace';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { BookmarkButton } from '@/shared/components/ui/BookmarkButton';

export function ProblemWorkspacePage() {
  const { problemId = '' } = useParams();
  const [problemCode, setProblemCode] = useState(problemId);
  const [problemUuid, setProblemUuid] = useState('');

  return (
    <div className="space-y-3 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Bài tập lập trình', to: ROUTES.CLIENT.PROBLEMS },
            { label: problemCode },
          ]}
        />
        <div className="flex items-center gap-3">
          {problemUuid && <BookmarkButton targetType="Problem" targetId={problemUuid} />}
          <Link
            to={ROUTES.CLIENT.PROBLEMS}
            className="text-[12.5px] font-medium text-[#64748B] hover:text-[#6D28D9] transition-colors"
          >
            ← Danh sách bài tập
          </Link>
        </div>
      </div>

      <ProblemCodingWorkspace
        problemId={problemId}
        onWorkspaceLoaded={(ws) => {
          setProblemCode(ws.problem.code);
          setProblemUuid(ws.problem.id);
        }}
      />
    </div>
  );
}
