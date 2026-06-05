// 브라우저에서 prettier standalone 으로 포맷. js/ts 만 지원
// (python/java/cpp 는 prettier 공식 파서가 없어 포맷 안 함).
import * as prettier from "prettier/standalone";
import * as babel from "prettier/plugins/babel";
import * as estree from "prettier/plugins/estree";
import * as tsPlugin from "prettier/plugins/typescript";
import type { Lang } from "./snippets";

const PARSER: Partial<Record<Lang, string>> = {
  javascript: "babel",
  typescript: "typescript",
};

export function canFormat(lang: Lang): boolean {
  return lang in PARSER;
}

/** 포맷 성공 시 결과 문자열, 실패(미완성 코드 등)·미지원 언어면 null. */
export async function formatCode(code: string, lang: Lang): Promise<string | null> {
  const parser = PARSER[lang];
  if (!parser) return null;
  try {
    const out = await prettier.format(code, {
      parser,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      plugins: [babel as any, estree as any, tsPlugin as any],
    });
    // 목표 코드는 끝 개행을 없앤 상태이므로 포맷 결과도 동일하게 맞춘다.
    return out.replace(/\n+$/g, "");
  } catch {
    return null;
  }
}
