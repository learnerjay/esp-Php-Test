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

import Controller from 'controller';
import SearchManager from 'search-manager';
import AdminIndexView from 'views/admin/index';
import {inject} from 'di';
import Language from 'language';
import EditView from 'views/edit';
import AdminPipelinesListForEntityType from 'views/admin/pipelines/list-for-entity-type';
const logger = console;

class AdminController extends Controller {

    /**
     * @private
     * @type {Language}
     */
    @inject(Language)
    language

    checkAccessGlobal() {
		logger.debug('>>> Entering checkAccessGlobal()');
        if (this.getUser().isAdmin()) {
		logger.debug('<<< Exiting checkAccessGlobal()');
            return true;
        }

        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    async actionPage(options) {
		logger.debug(`>>> Entering actionPage(options=${options})`);
        const page = options.page;

		const _start_actionPage = Date.now();
        if (options.options) {
            options = {
                ...Espo.Utils.parseUrlOptionsParam(options.options),
                ...options,
            };

            delete options.options;
        }

        if (!page) {
            throw new Error();
        }

        const methodName = 'action' + Espo.Utils.upperCaseFirst(page);
		logger.debug(`actionPage(options=${options}): methodName → ${methodName}`);

        if (this[methodName]) {
            this[methodName](options);

            return;
        }

        const defs = this.getPageDefs(page);
		logger.debug(`actionPage(options=${options}): defs → ${defs}`);

        if (!defs) {
            throw new Espo.Exceptions.NotFound();
        }

        if (defs.view && !defs.recordView) {
            this.main(defs.view, options);

			logger.info(`actionPage(options=${options}): API call took ${Date.now() - _start_actionPage} ms`);
            return;
        }

        if (!defs.recordView) {
            throw new Espo.Exceptions.NotFound();
        }

        const model = this.getSettingsModel();
		logger.debug(`actionPage(options=${options}): model → ${model}`);

        await model.fetch();

        model.id = '1';
		logger.debug(`actionPage(options=${options}): model.id → ${model.id}`);

        const view = defs.view ?? 'views/settings/edit';
		logger.debug(`actionPage(options=${options}): view → ${view}`);

        const ViewClass = await Espo.loader.requirePromise(view);
		logger.debug(`actionPage(options=${options}): ViewClass → ${ViewClass}`);

        if (!EditView.isPrototypeOf(ViewClass)) {
            throw new Error("View should inherit views/edit.");
        }

        let label = defs.label;
		logger.debug(`actionPage(options=${options}): label → ${label}`);

        if (defs.labelTranslation) {
            label = this.language.translatePath(defs.labelTranslation);
        }

        const editView = new ViewClass({
            model: model,
            headerTemplate: 'admin/settings/headers/page',
            recordView: defs.recordView,
            page: page,
            label: label,
            optionsToPass: [
                'page',
                'label',
            ],
        });

		logger.debug(`actionPage(options=${options}): editView → ${editView}`);
		logger.debug(`<<< Exiting actionPage(options=${options})`);
        this.main(editView);

    }

    // noinspection JSUnusedGlobalSymbols
    actionIndex(options) {
		logger.debug(`>>> Entering actionIndex(options=${options})`);
        let isReturn = options.isReturn;
        const key = 'index';
		logger.warn(`actionIndex(options=${options}): key → ${key}`);

        if (this.getRouter().backProcessed) {
            isReturn = true;
        }

        if (!isReturn && this.getStoredMainView(key)) {
            this.clearStoredMainView(key);
        }

        const view = new AdminIndexView();
		logger.debug(`actionIndex(options=${options}): view → ${view}`);

        this.main(view, null, view => {
            view.render();

            this.listenTo(view, 'clear-cache', this.clearCache);
			logger.debug(`<<< Exiting actionIndex(options=${options})`);
            this.listenTo(view, 'rebuild', this.rebuild);
        }, {
            useStored: isReturn,
            key: key,
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionUsers() {
		logger.debug('>>> Entering actionUsers()');
        this.getRouter().dispatch('User', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionUsers()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionPortalUsers() {
		logger.debug('>>> Entering actionPortalUsers()');
        this.getRouter().dispatch('PortalUser', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionPortalUsers()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionApiUsers() {
		logger.debug('>>> Entering actionApiUsers()');
        this.getRouter().dispatch('ApiUser', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionApiUsers()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionTeams() {
		logger.debug('>>> Entering actionTeams()');
        this.getRouter().dispatch('Team', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionTeams()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionRoles() {
		logger.debug('>>> Entering actionRoles()');
        this.getRouter().dispatch('Role', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionRoles()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionPortalRoles() {
		logger.debug('>>> Entering actionPortalRoles()');
        this.getRouter().dispatch('PortalRole', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionPortalRoles()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionPortals() {
		logger.debug('>>> Entering actionPortals()');
        this.getRouter().dispatch('Portal', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionPortals()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionLeadCapture() {
		logger.debug('>>> Entering actionLeadCapture()');
        this.getRouter().dispatch('LeadCapture', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionLeadCapture()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionEmailFilters() {
		logger.debug('>>> Entering actionEmailFilters()');
        this.getRouter().dispatch('EmailFilter', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionEmailFilters()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionGroupEmailFolders() {
		logger.debug('>>> Entering actionGroupEmailFolders()');
        this.getRouter().dispatch('GroupEmailFolder', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionGroupEmailFolders()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionEmailTemplates() {
		logger.debug('>>> Entering actionEmailTemplates()');
        this.getRouter().dispatch('EmailTemplate', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionEmailTemplates()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionPdfTemplates() {
		logger.debug('>>> Entering actionPdfTemplates()');
        this.getRouter().dispatch('Template', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionPdfTemplates()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionDashboardTemplates() {
		logger.debug('>>> Entering actionDashboardTemplates()');
        this.getRouter().dispatch('DashboardTemplate', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionDashboardTemplates()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionWebhooks() {
		logger.debug('>>> Entering actionWebhooks()');
        this.getRouter().dispatch('Webhook', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionWebhooks()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionLayoutSets() {
		logger.debug('>>> Entering actionLayoutSets()');
        this.getRouter().dispatch('LayoutSet', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionLayoutSets()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionWorkingTimeCalendar() {
		logger.debug('>>> Entering actionWorkingTimeCalendar()');
        this.getRouter().dispatch('WorkingTimeCalendar', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionWorkingTimeCalendar()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionAttachments() {
		logger.debug('>>> Entering actionAttachments()');
        this.getRouter().dispatch('Attachment', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionAttachments()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionAuthenticationProviders() {
		logger.debug('>>> Entering actionAuthenticationProviders()');
        this.getRouter().dispatch('AuthenticationProvider', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionAuthenticationProviders()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionAddressCountries() {
		logger.debug('>>> Entering actionAddressCountries()');
        this.getRouter().dispatch('AddressCountry', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionAddressCountries()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionEmailAddresses() {
		logger.debug('>>> Entering actionEmailAddresses()');
        this.getRouter().dispatch('EmailAddress', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionEmailAddresses()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionPhoneNumbers() {
		logger.debug('>>> Entering actionPhoneNumbers()');
        this.getRouter().dispatch('PhoneNumber', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionPhoneNumbers()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionPersonalEmailAccounts() {
		logger.debug('>>> Entering actionPersonalEmailAccounts()');
        this.getRouter().dispatch('EmailAccount', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionPersonalEmailAccounts()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionGroupEmailAccounts() {
		logger.debug('>>> Entering actionGroupEmailAccounts()');
        this.getRouter().dispatch('InboundEmail', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionGroupEmailAccounts()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionActionHistory() {
		logger.debug('>>> Entering actionActionHistory()');
        this.getRouter().dispatch('ActionHistoryRecord', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionActionHistory()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionImport() {
		logger.debug('>>> Entering actionImport()');
        this.getRouter().dispatch('Import', 'index', {fromAdmin: true});
		logger.debug('<<< Exiting actionImport()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionLayouts(options) {
		logger.debug(`>>> Entering actionLayouts(options=${options})`);
        const scope = options.scope || null;
        const type = options.type || null;
        const em = options.em || false;

        this.main('views/admin/layouts/index', {scope: scope, type: type, em: em});
		logger.debug(`<<< Exiting actionLayouts(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionLabelManager(options) {
		logger.debug(`>>> Entering actionLabelManager(options=${options})`);
        const scope = options.scope || null;
        const language = options.language || null;

        this.main('views/admin/label-manager/index', {scope: scope, language: language});
		logger.debug(`<<< Exiting actionLabelManager(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionTemplateManager(options) {
		logger.debug(`>>> Entering actionTemplateManager(options=${options})`);
        const name = options.name || null;

		logger.debug(`actionTemplateManager(options=${options}): name → ${name}`);
        this.main('views/admin/template-manager/index', {name: name});
		logger.debug(`<<< Exiting actionTemplateManager(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionFieldManager(options) {
		logger.debug(`>>> Entering actionFieldManager(options=${options})`);
        const scope = options.scope || null;
        const field = options.field || null;

        this.main('views/admin/field-manager/index', {scope: scope, field: field});
		logger.debug(`<<< Exiting actionFieldManager(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @param {Record} options
     */
    actionEntityManager(options) {
		logger.debug(`>>> Entering actionEntityManager(options=${options})`);
        const scope = options.scope || null;

        if (scope && options.edit) {
            this.main('views/admin/entity-manager/edit', {scope: scope});

            return;
        }

        if (options.create) {
            this.main('views/admin/entity-manager/edit');

            return;
        }

        if (scope && options.formula) {
            this.main('views/admin/entity-manager/formula', {scope: scope, type: options.type});

            return;
        }

        if (scope) {
            this.main('views/admin/entity-manager/scope', {scope: scope});

            return;
        }

        this.main('views/admin/entity-manager/index');
		logger.debug(`<<< Exiting actionEntityManager(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionLinkManager(options) {
		logger.debug(`>>> Entering actionLinkManager(options=${options})`);
        const scope = options.scope || null;

        this.main('views/admin/link-manager/index', {scope: scope});
		logger.debug(`<<< Exiting actionLinkManager(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionSystemRequirements() {
		logger.debug('>>> Entering actionSystemRequirements()');
        this.main('views/admin/system-requirements/index');
		logger.debug('<<< Exiting actionSystemRequirements()');
    }

    /**
     * @returns {module:models/settings}
     */
    getSettingsModel() {
		logger.debug('>>> Entering getSettingsModel()');
        const model = this.getConfig().clone();
        model.defs = this.getConfig().defs;
		logger.debug(`getSettingsModel(): model → ${model}`);

        this.listenTo(model, 'after:save', () => {
            this.getConfig().load();

            this._broadcastChannel.postMessage('update:config');
        });

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting getSettingsModel()');
        return model;
    }

    // noinspection JSUnusedGlobalSymbols
    actionAuthTokens() {
		logger.debug('>>> Entering actionAuthTokens()');
        this.collectionFactory.create('AuthToken', collection => {
            const searchManager = new SearchManager(collection, {storageKey: 'list'});
			logger.debug(`actionAuthTokens(): searchManager → ${searchManager}`);

            searchManager.loadStored();
            collection.where = searchManager.getWhere();
			logger.debug('<<< Exiting actionAuthTokens()');
            collection.maxSize = this.getConfig().get('recordsPerPage') || collection.maxSize;

            this.main('views/admin/auth-token/list', {
                scope: 'AuthToken',
                collection: collection,
                searchManager: searchManager
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     *
     * @param {Record} options
     */
    async actionPipelines(options = {}) {
		logger.debug(`>>> Entering actionPipelines(options=${options})`);
        if (options?.scope) {
            const collection = await this.collectionFactory.create('Pipeline');
			logger.debug(`actionPipelines(options=${options}): collection → ${collection}`);

            collection.maxSize = this.getConfig().get('recordsPerPage');

            collection.where = [{
                type: 'equals',
                attribute: 'entityType',
                value: options.scope,
            }];

            const view = new AdminPipelinesListForEntityType({
                scope: 'Pipeline',
                collection,
                targetEntityType: options.scope,
            });

			logger.debug(`actionPipelines(options=${options}): view → ${view}`);
			logger.debug(`actionPipelines(options=${options}): collection.where → ${collection.where}`);
            this.main(view);

            return;
        }

        this.main('views/admin/pipelines/main');
		logger.debug(`<<< Exiting actionPipelines(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionAuthLog() {
		logger.debug('>>> Entering actionAuthLog()');
        this.collectionFactory.create('AuthLogRecord', collection => {
            const searchManager = new SearchManager(collection, {storageKey: 'list'});
			logger.debug(`actionAuthLog(): searchManager → ${searchManager}`);

            searchManager.loadStored();

            collection.where = searchManager.getWhere();
			logger.debug('<<< Exiting actionAuthLog()');
            collection.maxSize = this.getConfig().get('recordsPerPage') || collection.maxSize;

            this.main('views/admin/auth-log-record/list', {
                scope: 'AuthLogRecord',
                collection: collection,
                searchManager: searchManager
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionAppSecrets() {
		logger.debug('>>> Entering actionAppSecrets()');
        this.getRouter().dispatch('AppSecret', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionAppSecrets()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionOAuthProviders() {
		logger.debug('>>> Entering actionOAuthProviders()');
        this.getRouter().dispatch('OAuthProvider', 'list', {fromAdmin: true});
		logger.debug('<<< Exiting actionOAuthProviders()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionJobs() {
		logger.debug('>>> Entering actionJobs()');
        this.collectionFactory.create('Job', collection => {
            const searchManager = new SearchManager(collection, {storageKey: 'list'});
			logger.debug(`actionJobs(): searchManager → ${searchManager}`);

            searchManager.loadStored();

            collection.where = searchManager.getWhere();
			logger.debug('<<< Exiting actionJobs()');
            collection.maxSize = this.getConfig().get('recordsPerPage') || collection.maxSize;

            this.main('views/admin/job/list', {
                scope: 'Job',
                collection: collection,
                searchManager: searchManager,
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionAppLog() {
		logger.debug('>>> Entering actionAppLog()');
        this.collectionFactory.create('AppLogRecord', collection => {
            const searchManager = new SearchManager(collection, {storageKey: 'list'});
			logger.debug(`actionAppLog(): searchManager → ${searchManager}`);

            searchManager.loadStored();

            collection.where = searchManager.getWhere();
			logger.debug('<<< Exiting actionAppLog()');
            collection.maxSize = this.getConfig().get('recordsPerPage') || collection.maxSize;

            this.main('views/list', {
                scope: 'AppLogRecord',
                collection: collection,
                searchManager: searchManager
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionIntegrations(options) {
		logger.debug(`>>> Entering actionIntegrations(options=${options})`);
        const integration = options.name || null;

        this.main('views/admin/integrations/index', {integration: integration});
		logger.debug(`<<< Exiting actionIntegrations(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionExtensions() {
		logger.debug('>>> Entering actionExtensions()');
        this.main('views/admin/extensions/index');
		logger.debug('<<< Exiting actionExtensions()');
    }

    rebuild() {
		logger.debug('>>> Entering rebuild()');
        if (this.rebuildRunning) {
            return;
        }

        this.rebuildRunning = true;

		logger.debug(`rebuild(): this.rebuildRunning → ${this.rebuildRunning}`);
        Espo.Ui.notify(this.language.translate('pleaseWait', 'messages'));

        Espo.Ajax
            .postRequest('Admin/rebuild')
            .then(() => {
                const msg = this.language.translate('Rebuild has been done', 'labels', 'Admin');
				logger.debug(`rebuild(): msg → ${msg}`);

                Espo.Ui.success(msg);

                this.rebuildRunning = false;
            })
            .catch(() => {
                this.rebuildRunning = false;
            });
			logger.debug('<<< Exiting rebuild()');
    }

    clearCache() {
		logger.debug('>>> Entering clearCache()');
        if (this.clearCacheRunning) {
            return;
        }

        this.clearCacheRunning = true;

		logger.debug(`clearCache(): this.clearCacheRunning → ${this.clearCacheRunning}`);
        Espo.Ui.notify(this.language.translate('pleaseWait', 'messages'));

        Espo.Ajax.postRequest('Admin/clearCache')
            .then(() => {
                const msg = this.language.translate('Cache has been cleared', 'labels', 'Admin');
				logger.debug(`clearCache(): msg → ${msg}`);

                Espo.Ui.success(msg);

                this.clearCacheRunning = false;
            })
            .catch(() => {
                this.clearCacheRunning = false;
            });
			logger.debug('<<< Exiting clearCache()');
    }

    /**
     * @returns {Object|null}
     */
    getPageDefs(page) {
		logger.debug(`>>> Entering getPageDefs(page=${page})`);
        const panelsDefs = this.getMetadata().get(['app', 'adminPanel']) || {};

		logger.debug(`getPageDefs(page=${page}): panelsDefs → ${panelsDefs}`);
        let resultDefs = null;
		logger.debug(`getPageDefs(page=${page}): resultDefs → ${resultDefs}`);

        for (const panelKey in panelsDefs) {
            const itemList = panelsDefs[panelKey].itemList || [];

            for (const defs of itemList) {
                if (defs.url === '#Admin/' + page) {
                    resultDefs = defs;

                    break;
                }
            }

            if (resultDefs) {
                break;
            }
        }

		logger.debug(`<<< Exiting getPageDefs(page=${page})`);
        return resultDefs;
    }
}

export default AdminController;
