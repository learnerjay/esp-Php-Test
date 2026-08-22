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

import MainView, {MainViewOptions} from 'views/main';
import Model from 'model';
import type View from 'view';
const logger = console;

export interface EditViewSchema {
    model: Model;
    options: EditViewOptions;
}

export interface EditViewOptions extends MainViewOptions {
    rootUrl?: string;
    params?: {
        rootUrl?: string;
        rootData?: Record<string, unknown>;
        focusForCreate?: boolean;
    };
    recordView?: string;
}

type RecordView = View & {
    setupReuse?: () => void;
    getMode: () => 'detail' | 'edit';
}

/**
 * An edit view.
 */
class EditView<S extends EditViewSchema = EditViewSchema> extends MainView<S> {

    protected template: string = 'edit'

    readonly name = 'Edit'

    protected optionsToPass: string[] = [
        'returnUrl',
        'returnDispatchParams',
        'attributes',
        'rootUrl',
        'duplicateSourceId',
        'returnAfterCreate',
        'highlightFieldList',
    ]

    /**
     * A header view name.
     */
    protected headerView = 'views/header'

    /**
     * A record view name.
     */
    protected recordView = 'views/record/edit'

    /**
     * A root breadcrumb item not to be a link.
     */
    protected readonly rootLinkDisabled: boolean = false

    /**
     * A root URL.
     */
    protected rootUrl: string

    private nameAttribute: string = 'name'

    protected entityType: string | null

    protected setup() {
		logger.debug('>>> Entering setup()');
        if (!this.model.entityType) {
            throw new Error('No entity type.');
        }

        this.entityType = this.model.entityType;

		logger.debug(`setup(): this.entityType → ${this.entityType}`);
        this.headerView = this.options.headerView || this.headerView;
        this.recordView = this.options.recordView || this.recordView;
		logger.debug(`setup(): this.headerView → ${this.headerView}`);

        this.rootUrl = this.options.rootUrl ?? this.options.params?.rootUrl ?? this.rootUrl ?? `#${this.scope}`;
		logger.debug(`setup(): this.recordView → ${this.recordView}`);

        if (this.entityType) {
			logger.debug(`setup(): this.rootUrl → ${this.rootUrl}`);
            this.nameAttribute = this.getMetadata().get(`clientDefs.${this.entityType}.nameAttribute`) ??
                this.nameAttribute;
        }

        this.setupHeader();
        this.setupRecord();
		logger.debug('<<< Exiting setup()');
    }

    protected setupFinal() {
		logger.debug('>>> Entering setupFinal()');
        super.setupFinal();

        this.wait(
            this.getHelper().processSetupHandlers(this, 'edit')
        );
		logger.debug('<<< Exiting setupFinal()');
    }

    /**
     * Set up a header.
     */
    protected setupHeader() {
		logger.debug('>>> Entering setupHeader()');
        this.createView('header', this.headerView, {
            model: this.model,
            fullSelector: '#main > .header',
            scope: this.scope,
        });
		logger.debug('<<< Exiting setupHeader()');
    }

    /**
     * Set up a record.
     */
    protected setupRecord() {
		logger.debug('>>> Entering setupRecord()');
        const o = {
            model: this.model,
            fullSelector: '#main > .record',
            scope: this.scope,
            shortcutKeysEnabled: true,
        } as Record<string, unknown>;

        this.optionsToPass.forEach(option => {
            o[option] = this.options[option];
        });

        const params = this.options.params ?? {};

        o.rootUrl = this.rootUrl;
		logger.debug(`setupRecord(): o.rootUrl → ${o.rootUrl}`);

        if (params.rootData) {
            o.rootData = params.rootData;
			logger.debug(`setupRecord(): o.rootData → ${o.rootData}`);
        }

        if (params.focusForCreate) {
            o.focusForCreate = true;
			logger.debug(`setupRecord(): o.focusForCreate → ${o.focusForCreate}`);
        }

		logger.debug('<<< Exiting setupRecord()');
        return this.createView('record', this.getRecordViewName(), o);
    }

    protected getRecordView(): RecordView {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView<RecordView>('record') as RecordView;
    }

    /**
     * Get a record view name.
     */
    private getRecordViewName(): string {
		logger.debug('>>> Entering getRecordViewName()');
		logger.debug('<<< Exiting getRecordViewName()');
        return this.getMetadata().get('clientDefs.' + this.scope + '.recordViews.edit') ?? this.recordView;
    }

    getHeader(): string {
        const scopeLabel = this.getLanguage().translate(this.scope, 'scopeNamesPlural');
		logger.debug(`getHeader(): scopeLabel → ${scopeLabel}`);

        let root = document.createElement('span');
		logger.warn(`getHeader(): root → ${root}`);
        root.textContent = scopeLabel;
        root.style.userSelect = 'none';
		logger.debug(`getHeader(): root.textContent → ${root.textContent}`);

        if (!this.options.noHeaderLinks && !this.rootLinkDisabled) {
			logger.debug('>>> Entering getHeader()');
            const a = document.createElement('a');
            a.href = this.rootUrl;
            a.classList.add('action');
			logger.debug(`getHeader(): a.href → ${a.href}`);
            a.dataset.action = 'navigateToRoot';
            a.text = scopeLabel;
			logger.debug(`getHeader(): a.text → ${a.text}`);

            root = document.createElement('span');
            root.style.userSelect = 'none';
			logger.debug('<<< Exiting getHeader()');
            root.append(a);
        }

        const iconHtml = this.getHeaderIconHtml();
		logger.debug(`getHeader(): iconHtml → ${iconHtml}`);

        if (iconHtml) {
            root.insertAdjacentHTML('afterbegin', iconHtml);
        }

        if (this.model.isNew()) {
            const create = document.createElement('span');
			logger.debug(`getHeader(): create → ${create}`);
            create.textContent = this.getLanguage().translate('create');
            create.style.userSelect = 'none';

            return this.buildHeaderHtml([root, create]);
        }

        const name = this.model.attributes[this.nameAttribute] || this.model.id;
		logger.debug(`getHeader(): name → ${name}`);

        let title = document.createElement('span');
        title.textContent = name;

		logger.debug(`getHeader(): title.textContent → ${title.textContent}`);
        if (!this.options.noHeaderLinks) {
            const url = `#${this.scope}/view/${this.model.id}`;

            const a = document.createElement('a');
			logger.debug(`getHeader(): a → ${a}`);
            a.href = url;
            a.classList.add('action');

            a.append(title);

            title = a;
        }

		logger.debug(`getHeader(): title → ${title}`);
        return this.buildHeaderHtml([root, title]);
    }

    updatePageTitle() {
		logger.debug('>>> Entering updatePageTitle()');
        if (this.model.isNew()) {
            const title = this.getLanguage().translate('Create') + ' ' +
                this.getLanguage().translate(this.scope, 'scopeNames');

            this.setPageTitle(title);

            return;
        }

        const name = this.model.attributes[this.nameAttribute];
		logger.debug(`updatePageTitle(): name → ${name}`);

        const title = name ? name : this.getLanguage().translate(this.scope, 'scopeNames');
		logger.debug(`updatePageTitle(): title → ${title}`);

        this.setPageTitle(title);
		logger.debug('<<< Exiting updatePageTitle()');
    }

    setupReuse(params: Record<string, unknown>) {
		logger.debug(`>>> Entering setupReuse(params=${params})`);
        // noinspection BadExpressionStatementJS
        params;

        const recordView = this.getRecordView();
		logger.debug(`setupReuse(params=${params}): recordView → ${recordView}`);

        if (!recordView) {
            return;
        }

        if (!recordView.setupReuse) {
            return;
        }

        recordView.setupReuse();
		logger.debug(`<<< Exiting setupReuse(params=${params})`);
    }
}

export default EditView;
