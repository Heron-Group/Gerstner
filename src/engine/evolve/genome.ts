/**
 * The IEC Lab's gene format (reference: Heron-Group/Research src/engine/genome.ts),
 * trimmed to what recipes need: every gene here is an ordered enum.
 *
 * Keeping the lab's shape means a later brief can hand these schemas to the
 * IEC Lab and run them with any of its methods.
 */

interface GeneBase {
  /** Stable key, used in genomes and logs. Never change it once runs exist. */
  id: string;
  /** Human-readable name shown in the inspector. */
  label: string;
  /** Optional plain-English note on what the gene does. */
  description?: string;
}

export interface EnumGene extends GeneBase {
  type: 'enum';
  options: string[];
  default: string;
  /**
   * Ordered options: mutation moves along the list (inwards at either end),
   * and distance is the difference in position.
   */
  ordered?: boolean;
  /** Display names for options, if the values are ids. */
  names?: Record<string, string>;
}

export type Gene = EnumGene;

export interface GeneSchema {
  id: string;
  name: string;
  genes: Gene[];
  /** Which visual draws genomes of this schema. */
  phenotype?: string;
}

/** One value per gene id. Every value here is a string (an option of its gene). */
export type Genome = Record<string, number | string>;

/** The display name of a gene's value. */
export function optionName(gene: EnumGene, value: string | number): string {
  return gene.names?.[String(value)] ?? String(value);
}
