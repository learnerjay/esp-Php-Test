/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

import {View as BullView} from 'bullbone';
import Model from 'model';
import Collection from 'collection';
import Ui from 'ui';
import type Preferences from 'models/preferences';
import type Settings from 'models/settings';
import type User from 'models/user';
import type ViewHelper from 'view-helper';
import type AclManager from 'acl-manager';
import type ModelFactory from 'model-factory';
import type CollectionFactory from 'collection-factory';
import type Router from 'router';
import type Storage from 'storage';
import type SessionStorage from 'session-storage';
import type Language from 'language';
import type Metadata from 'metadata';
import type Cache from 'cache';
import type DateTime from 'date-time';
import type NumberUtil from 'number-util';
import type FieldManager from 'field-manager';
import type BaseController from 'controllers/base';
import type ThemeManager from 'theme-manager';
const logger = console;

export interface ConfirmOptions {
    message: string;
    confirmText?: string;
    cancelText?: string;
    confirmStyle?: 'danger' | 'success' | 'warning' | 'default';
    backdrop?: 'static' | boolean;
    cancelCallback?: () => void;
}

/**
 * @param {MouseEvent} event DOM event.
 * @param {HTMLElement} includeInactive A target element.
 */
type ActionHandlerCallback = (event: MouseEvent, element: HTMLElement) => void;

export interface ViewSchema {
    model?: Model;
    collection?: Collection;
    options?: Record<string, any>;
}

/**
 * A base view. All views should extend this class.
 *
 * @see https://docs.espocrm.com/development/view/
 */
export default class View<S extends ViewSchema = ViewSchema> extends BullView<S['model'], S['collection']> {

    /**
     * A model.
     */
    model: S['model']

    /**
     * A collection.
     */
    collection: S['collection']

    /**
     * Options.
     */
    options: Record<string, any> & S['options']

    /**
     * @param options Options.
     */
    constructor(
        options: Record<string, any> & S['options'] = {}
    ) {
        super(options);

        if (options.model) {
            this.model = options.model;
        }

        if (options.collection) {
            this.collection = options.collection;
        }
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * When the view is ready. Can be useful to prevent race condition when re-initialization is needed
     * in-between initialization and render.
     *
     * @todo Move to Bull.View.
     */
    whenReady(): Promise<void> {
		logger.info('>>> Entering whenReady()');
        if (this.isReady) {
            return Promise.resolve();
        }

        return new Promise<void>(resolve => {
            this.once('ready', () => resolve());
        });
		logger.info('<<< Exiting whenReady()');
    }

    /**
     * Add a DOM click event handler for a target defined by `data-action="{name}"` attribute.
     *
     * @param action An action name.
     * @param handler A handler.
     */
    addActionHandler(action: string, handler: ActionHandlerCallback) {
		logger.info(`>>> Entering addActionHandler(action=${action},handler=${handler})`);
        // The key should be in sync with one in Utils.handleAction.
        const fullAction = `click [data-action="${action}"]`;
		logger.debug(`addActionHandler(action=${action},handler=${handler}): fullAction → ${fullAction}`);

        this.events[fullAction] = e => {
            // noinspection JSUnresolvedReference
            handler.call(this, e.originalEvent as MouseEvent, e.currentTarget as HTMLElement);
        };
		logger.info(`<<< Exiting addActionHandler(action=${action},handler=${handler})`);
    }

    /**
     * Escape a string.
     */
    escapeString(string: string): string {
		logger.info(`>>> Entering escapeString(string=${string})`);
		logger.info(`<<< Exiting escapeString(string=${string})`);
        return Handlebars.Utils.escapeExpression(string);
    }

    /**
     * Show a notify-message.
     *
     * @deprecated Use `Espo.Ui.notify`.
     * @param {string|false} label
     * @param {string} [type]
     * @param {number} [timeout]
     * @param {string} [scope]
     */
    notify(label: string | false, type: string, timeout: number, scope: string) {
		logger.info(`>>> Entering notify(label=${label},type=${type},timeout=${timeout},scope=${scope})`);
        if (!label) {
            // @ts-ignore
            Ui.notify(false);

            return;
        }

        let timeoutInternal : number | undefined = timeout || 2000;

        if (!type) {
            timeoutInternal = undefined;
        }

        const text = this.getLanguage().translate(label, 'labels', scope || undefined);
		logger.debug(`notify(label=${label},type=${type},timeout=${timeout},scope=${scope}): text → ${text}`);

        // @ts-ignore
        Ui.notify(text, type, timeoutInternal);
		logger.info(`<<< Exiting notify(label=${label},type=${type},timeout=${timeout},scope=${scope})`);
    }

    /**
     * Get a view-helper.
     */
    getHelper(): ViewHelper {
		logger.info('>>> Entering getHelper()');
		logger.info('<<< Exiting getHelper()');
        return this._helper as ViewHelper;
    }

    /**
     * Get a current user.
     */
    getUser(): User {
		logger.info('>>> Entering getUser()');
        // @ts-ignore
		logger.info('<<< Exiting getUser()');
        return this._helper.user;
    }

    /**
     * Get the preferences.
     */
    getPreferences(): Preferences {
		logger.info('>>> Entering getPreferences()');
        // @ts-ignore
		logger.info('<<< Exiting getPreferences()');
        return this._helper.preferences;
    }

    /**
     * Get the config.
     */
    getConfig(): Settings {
		logger.info('>>> Entering getConfig()');
        // @ts-ignore
		logger.info('<<< Exiting getConfig()');
        return this._helper.settings;
    }

    /**
     * Get the ACL.
     */
    getAcl(): AclManager {
		logger.info('>>> Entering getAcl()');
        // @ts-ignore
		logger.info('<<< Exiting getAcl()');
        return this._helper.acl;
    }

    /**
     * Get the model factory.
     */
    getModelFactory(): ModelFactory {
		logger.info('>>> Entering getModelFactory()');
        // @ts-ignore
		logger.info('<<< Exiting getModelFactory()');
        return this._helper.modelFactory;
    }

    /**
     * Get the collection factory.
     */
    getCollectionFactory(): CollectionFactory{
		logger.info('>>> Entering getCollectionFactory()');
        // @ts-ignore
		logger.info('<<< Exiting getCollectionFactory()');
        return this._helper.collectionFactory;
    }

    /**
     * Get the router.
     */
    getRouter(): Router {
		logger.info('>>> Entering getRouter()');
        // @ts-ignore
		logger.info('<<< Exiting getRouter()');
        return this._helper.router;
    }

    /**
     * Get the storage-util.
     */
    getStorage(): Storage {
		logger.info('>>> Entering getStorage()');
        // @ts-ignore
		logger.info('<<< Exiting getStorage()');
        return this._helper.storage;
    }

    /**
     * Get the session-storage-util.
     */
    getSessionStorage(): SessionStorage{
		logger.info('>>> Entering getSessionStorage()');
        // @ts-ignore
		logger.info('<<< Exiting getSessionStorage()');
        return this._helper.sessionStorage;
    }

    /**
     * Get the language-util.
     */
    getLanguage(): Language {
		logger.info('>>> Entering getLanguage()');
        // @ts-ignore
		logger.info('<<< Exiting getLanguage()');
        return this._helper.language;
    }

    /**
     * Get metadata.
     */
    getMetadata(): Metadata {
		logger.info('>>> Entering getMetadata()');
        // @ts-ignore
		logger.info('<<< Exiting getMetadata()');
        return this._helper.metadata;
    }

    /**
     * Get the cache-util.
     */
    getCache(): Cache {
		logger.info('>>> Entering getCache()');
        // @ts-ignore
		logger.info('<<< Exiting getCache()');
        return this._helper.cache;
    }

    /**
     * Get the date-time util.
     */
    getDateTime(): DateTime {
		logger.info('>>> Entering getDateTime()');
        // @ts-ignore
		logger.info('<<< Exiting getDateTime()');
        return this._helper.dateTime;
    }

    /**
     * Get the number-util.
     */
    getNumberUtil(): NumberUtil{
		logger.info('>>> Entering getNumberUtil()');
        // @ts-ignore
		logger.info('<<< Exiting getNumberUtil()');
        return this._helper.numberUtil;
    }

    /**
     * Get the field manager.
     */
    getFieldManager(): FieldManager {
		logger.info('>>> Entering getFieldManager()');
        // @ts-ignore
		logger.info('<<< Exiting getFieldManager()');
        return this._helper.fieldManager;
    }

    /**
     * Get the base-controller.
     *
     * @internal
     */
    getBaseController(): BaseController {
		logger.info('>>> Entering getBaseController()');
        // @ts-ignore
		logger.info('<<< Exiting getBaseController()');
        return this._helper.baseController;
    }

    /**
     * Get the theme manager.
     */
    getThemeManager(): ThemeManager {
		logger.info('>>> Entering getThemeManager()');
        // @ts-ignore
		logger.info('<<< Exiting getThemeManager()');
        return this._helper.themeManager;
    }

    /**
     * Update a page title. Supposed to be overridden if needed.
     */
    updatePageTitle() {
		logger.info('>>> Entering updatePageTitle()');
        const title = this.getConfig().get('applicationName') || 'EspoCRM';

		logger.debug(`updatePageTitle(): title → ${title}`);
        this.setPageTitle(title);
		logger.info('<<< Exiting updatePageTitle()');
    }

    /**
     * Set a page title.
     *
     * @param title A title.
     */
    protected setPageTitle(title: string) {
		logger.info(`>>> Entering setPageTitle(title=${title})`);
        this.getHelper().pageTitle.setTitle(title);
		logger.info(`<<< Exiting setPageTitle(title=${title})`);
    }

    /**
     * Translate a label.
     *
     * @param label Label.
     * @param [category='labels'] Category.
     * @param [scope='Global'] Scope.
     * @returns {string}
     */
    translate(
        label: string,
        category?: string | 'messages' | 'labels' | 'fields' | 'links' | 'scopeNames' | 'scopeNamesPlural',
        scope?: string | null,
    ): string {

        return this.getLanguage().translate(label, category, scope);
    }

    /**
     * Get a base path.
     */
    getBasePath(): string {
		logger.info('>>> Entering getBasePath()');
        // @ts-ignore
		logger.info('<<< Exiting getBasePath()');
        return this._helper.basePath || '';
    }

    /**
     * Show a confirmation dialog.
     *
     * @param options A message or options.
     * @param [callback] A callback. Deprecated, use a promise.
     * @param [context] A context. Deprecated.
     * @returns {Promise} To be resolved if confirmed.
     */
    confirm(options: ConfirmOptions, callback = undefined, context= undefined): Promise<any> {
		logger.info(`>>> Entering confirm(options=${options},callback=${callback},context=${context})`);
        let message: string;

        let o: ConfirmOptions | Record<string, any>;

        if (typeof options === 'string' || options instanceof String) {
            message = options.toString();

            o = {};
        } else {
            o = options ?? {};

            message = options.message;
        }

        if (message) {
            message = this.getHelper()
                .transformMarkdownText(message, {linksInNewTab: true})
                .toString();
        }

        const confirmText = options.confirmText || this.translate('Yes');
		logger.debug(`confirm(options=${options},callback=${callback},context=${context}): confirmText → ${confirmText}`);
		logger.debug(`confirm(options=${options},callback=${callback},context=${context}): message → ${message}`);
        const confirmStyle = options.confirmStyle || null;
        const cancelText = options.cancelText || this.translate('Cancel');

		logger.info(`<<< Exiting confirm(options=${options},callback=${callback},context=${context})`);
        return Ui.confirm(message, {
            confirmText: confirmText,
            cancelText: cancelText,
            confirmStyle: confirmStyle ?? undefined,
            backdrop: ('backdrop' in o) ? o.backdrop : true,
            isHtml: true,
            cancelCallback: options.cancelCallback,
        }, callback, context);
    }
}
