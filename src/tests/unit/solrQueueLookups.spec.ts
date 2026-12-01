import axios from "axios";
import { afterAll, expect, it, vi } from "vitest";
import {
  getIndexedQualityErrorCodes,
  getMainRecordTitlesForEdition,
} from "../../server/solr/solr";
import type { ConceptSchemeDocument } from "../../server/types/jskos";
import { SearchFilter } from "../../server/solr/search/SearchFilter";

const request = vi.spyOn(axios, "request").mockResolvedValue({
  data: { response: { docs: [] } },
});

afterAll(() => request.mockRestore());

it("keeps each queue lookup's filter and fields independent", async () => {
  const edition = (parent: string) => ({
    uri: `http://bartoc.org/en/node/2${parent}`,
    versionOf: [{ uri: `http://bartoc.org/en/node/${parent}` }],
  }) as ConceptSchemeDocument;

  await getMainRecordTitlesForEdition(edition("11"));
  await getIndexedQualityErrorCodes("http://bartoc.org/en/node/12");
  await getMainRecordTitlesForEdition(edition("13"));
  await getIndexedQualityErrorCodes("http://bartoc.org/en/node/14");

  const params = request.mock.calls.map(([options]) =>
    options.params as { fl: string; fq: string[] },
  );
  expect(params).toHaveLength(4);
  expect(params.map(({ fl }) => fl)).toEqual([
    "fullrecord", "quality_error_ss", "fullrecord", "quality_error_ss",
  ]);
  expect(params.map(({ fq }) => fq)).toEqual([11, 12, 13, 14].map(id => [
    new SearchFilter("id").equals(`http://bartoc.org/en/node/${id}`)
      .toHttpQueryStringParameter(),
  ]));
});
