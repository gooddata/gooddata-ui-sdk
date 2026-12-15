// (C) 2026 GoodData Corporation

/**
 * The AWS partition of a region. A region of another partition, such as GovCloud or China, is not listed,
 * but its code can be entered.
 */
type AwsPartition = "aws" | "aws-eusc";

interface IAwsRegion {
    code: string;
    /**
     * The name AWS gives the region. AWS uses the English names in every language, so they are data, not
     * translated strings.
     */
    name: string;
    partition: AwsPartition;
}

/**
 * The listed regions, grouped by partition and sorted by name within it.
 *
 * Commercial regions: https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions.html
 * (10 Dec 2026). The European Sovereign Cloud region is named as in the design, because that page does not
 * list it.
 */
export const AWS_REGIONS: readonly IAwsRegion[] = [
    { code: "af-south-1", name: "Africa (Cape Town)", partition: "aws" },
    { code: "ap-east-1", name: "Asia Pacific (Hong Kong)", partition: "aws" },
    { code: "ap-south-2", name: "Asia Pacific (Hyderabad)", partition: "aws" },
    { code: "ap-southeast-3", name: "Asia Pacific (Jakarta)", partition: "aws" },
    { code: "ap-southeast-5", name: "Asia Pacific (Malaysia)", partition: "aws" },
    { code: "ap-southeast-4", name: "Asia Pacific (Melbourne)", partition: "aws" },
    { code: "ap-south-1", name: "Asia Pacific (Mumbai)", partition: "aws" },
    { code: "ap-southeast-6", name: "Asia Pacific (New Zealand)", partition: "aws" },
    { code: "ap-northeast-3", name: "Asia Pacific (Osaka)", partition: "aws" },
    { code: "ap-northeast-2", name: "Asia Pacific (Seoul)", partition: "aws" },
    { code: "ap-southeast-1", name: "Asia Pacific (Singapore)", partition: "aws" },
    { code: "ap-southeast-2", name: "Asia Pacific (Sydney)", partition: "aws" },
    { code: "ap-east-2", name: "Asia Pacific (Taipei)", partition: "aws" },
    { code: "ap-southeast-7", name: "Asia Pacific (Thailand)", partition: "aws" },
    { code: "ap-northeast-1", name: "Asia Pacific (Tokyo)", partition: "aws" },
    { code: "ca-central-1", name: "Canada (Central)", partition: "aws" },
    { code: "ca-west-1", name: "Canada West (Calgary)", partition: "aws" },
    { code: "eu-central-1", name: "Europe (Frankfurt)", partition: "aws" },
    { code: "eu-west-1", name: "Europe (Ireland)", partition: "aws" },
    { code: "eu-west-2", name: "Europe (London)", partition: "aws" },
    { code: "eu-south-1", name: "Europe (Milan)", partition: "aws" },
    { code: "eu-west-3", name: "Europe (Paris)", partition: "aws" },
    { code: "eu-south-2", name: "Europe (Spain)", partition: "aws" },
    { code: "eu-north-1", name: "Europe (Stockholm)", partition: "aws" },
    { code: "eu-central-2", name: "Europe (Zurich)", partition: "aws" },
    { code: "il-central-1", name: "Israel (Tel Aviv)", partition: "aws" },
    { code: "mx-central-1", name: "Mexico (Central)", partition: "aws" },
    { code: "me-south-1", name: "Middle East (Bahrain)", partition: "aws" },
    { code: "me-central-1", name: "Middle East (UAE)", partition: "aws" },
    { code: "sa-east-1", name: "South America (São Paulo)", partition: "aws" },
    { code: "us-east-1", name: "US East (N. Virginia)", partition: "aws" },
    { code: "us-east-2", name: "US East (Ohio)", partition: "aws" },
    { code: "us-west-1", name: "US West (N. California)", partition: "aws" },
    { code: "us-west-2", name: "US West (Oregon)", partition: "aws" },
    { code: "eusc-de-east-1", name: "Germany (Brandenburg)", partition: "aws-eusc" },
];

// The shape of a real region code, so that a typo is not offered as one. The length is the most the
// Amazon S3 destination backend takes.
const REGION_CODE_PATTERN = /^[a-z]{2,4}(?:-[a-z]+)+-\d+$/;
const REGION_CODE_MAX_LENGTH = 32;

/**
 * Tells whether the text has the shape of an AWS region code, such as us-gov-west-1, as the
 * {@link UiAwsRegionCombobox} accepts it. Whether the region exists is left to the service that uses it.
 *
 * @internal
 */
export function isAwsRegionCode(text: string): boolean {
    return text.length <= REGION_CODE_MAX_LENGTH && REGION_CODE_PATTERN.test(text);
}

export function findAwsRegion(code: string): IAwsRegion | undefined {
    return AWS_REGIONS.find((region) => region.code === code);
}
