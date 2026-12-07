// (C) 2026 GoodData Corporation

import {
    type IUserApiTokensService,
    type IUserService,
    type IUserSettingsService,
} from "@gooddata/sdk-backend-spi";
import { type IUser } from "@gooddata/sdk-model";

import { type DecoratorFactories } from "./types.js";

export class UserServiceDecorator implements IUserService {
    constructor(
        private readonly decorated: IUserService,
        private readonly factories: DecoratorFactories,
    ) {}

    public settings(): IUserSettingsService {
        const { userSettings } = this.factories;

        if (userSettings) {
            return userSettings(this.decorated.settings());
        }

        return this.decorated.settings();
    }

    public getUser(): Promise<IUser> {
        return this.decorated.getUser();
    }

    public getUserWithDetails(): Promise<IUser> {
        return this.decorated.getUserWithDetails();
    }

    public apiTokens(): IUserApiTokensService {
        return this.decorated.apiTokens();
    }
}
