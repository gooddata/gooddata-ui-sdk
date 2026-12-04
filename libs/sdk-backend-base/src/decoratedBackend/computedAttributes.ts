// (C) 2026 GoodData Corporation

import {
    type IComputedAttributeReferencing,
    type IComputedAttributesQuery,
    type IGetComputedAttributeOptions,
    type IMeasureExpressionToken,
    type ISaveComputedAttributeOptions,
    type IWorkspaceComputedAttributesService,
} from "@gooddata/sdk-backend-spi";
import {
    type IComputedAttributeMetadataObject,
    type IComputedAttributeMetadataObjectDefinition,
    type IMetadataObjectBase,
    type IMetadataObjectIdentity,
    type IObjectCertificationWrite,
    type ObjRef,
} from "@gooddata/sdk-model";

/**
 * @alpha
 */
export abstract class DecoratedWorkspaceComputedAttributesService implements IWorkspaceComputedAttributesService {
    protected constructor(protected readonly decorated: IWorkspaceComputedAttributesService) {}

    public createComputedAttribute(
        computedAttribute: IComputedAttributeMetadataObjectDefinition,
        options?: ISaveComputedAttributeOptions,
    ): Promise<IComputedAttributeMetadataObject> {
        return this.decorated.createComputedAttribute(computedAttribute, options);
    }

    public updateComputedAttribute(
        computedAttribute: IComputedAttributeMetadataObject,
    ): Promise<IComputedAttributeMetadataObject> {
        return this.decorated.updateComputedAttribute(computedAttribute);
    }

    public updateComputedAttributeMeta(
        computedAttribute: Partial<IMetadataObjectBase> & IMetadataObjectIdentity,
    ): Promise<IComputedAttributeMetadataObject> {
        return this.decorated.updateComputedAttributeMeta(computedAttribute);
    }

    public deleteComputedAttribute(ref: ObjRef): Promise<void> {
        return this.decorated.deleteComputedAttribute(ref);
    }

    public setCertification(ref: ObjRef, certification?: IObjectCertificationWrite): Promise<void> {
        return this.decorated.setCertification(ref, certification);
    }

    public getComputedAttribute(
        ref: ObjRef,
        options?: IGetComputedAttributeOptions,
    ): Promise<IComputedAttributeMetadataObject> {
        return this.decorated.getComputedAttribute(ref, options);
    }

    public getComputedAttributeExpressionTokens(ref: ObjRef): Promise<IMeasureExpressionToken[]> {
        return this.decorated.getComputedAttributeExpressionTokens(ref);
    }

    public getComputedAttributeReferencingObjects(ref: ObjRef): Promise<IComputedAttributeReferencing> {
        return this.decorated.getComputedAttributeReferencingObjects(ref);
    }

    public getComputedAttributesQuery(): IComputedAttributesQuery {
        return this.decorated.getComputedAttributesQuery();
    }
}
