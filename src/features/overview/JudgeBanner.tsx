import { Banner } from '../../shared/ui/Banner';

interface Props {
  errors: number;
  judgedReads: number;
  detail: string | null;
}

/** Shown when the LLM judge failed on any judged read in the range. */
export function JudgeBanner({ errors, judgedReads, detail }: Props) {
  if (errors === 0) return null;
  return (
    <Banner icon>
      <strong>
        LLM judge failed on {errors} of {judgedReads} judged call{judgedReads === 1 ? '' : 's'}.
      </strong>{' '}
      Each failure added +30 points, so the plugin asked for approval to be safe.
      {detail && <span className="banner__detail"> Latest: {detail}</span>}
    </Banner>
  );
}
