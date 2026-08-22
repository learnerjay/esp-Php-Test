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

import View from 'view';
const logger = console;

class ExternalAccountIndex extends View {

    template = 'external-account/index'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            externalAccountList: this.externalAccountList,
            id: this.id,
            externalAccountListCount: this.externalAccountList.length
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addHandler('click', '#external-account-menu a.external-account-link', (e, target) => {
            const id = `${target.dataset.id}__${this.userId}`;
			logger.debug(`setup(): id → ${id}`);

            this.openExternalAccount(id);
        });

        this.externalAccountList = this.collection.models.map(model => model.getClonedAttributes());

        this.userId = this.getUser().id;
        this.id = this.options.id || null;

        if (this.id) {
            this.userId = this.id.split('__')[1];
			logger.debug(`setup(): this.id → ${this.id}`);
        }

        this.on('after:render', () => {
            this.renderHeader();

            if (!this.id) {
                this.renderDefaultPage();
            } else {
                this.openExternalAccount(this.id);
				logger.debug('<<< Exiting setup()');
            }
        });
    }

    openExternalAccount(id) {
		logger.debug(`>>> Entering openExternalAccount(id=${id})`);
        this.id = id;

        const integration = this.integration = id.split('__')[0];
		logger.debug(`openExternalAccount(id=${id}): id → ${id}`);

        this.userId = id.split('__')[1];
		logger.debug(`openExternalAccount(id=${id}): integration → ${integration}`);
		logger.debug(`openExternalAccount(id=${id}): this.id → ${this.id}`);

        this.getRouter().navigate(`#ExternalAccount/edit/${id}`, {trigger: false});

        const authMethod = this.getMetadata().get(['integrations', integration, 'authMethod']);
		logger.debug(`openExternalAccount(id=${id}): authMethod → ${authMethod}`);

        const viewName =
            this.getMetadata().get(['integrations', integration, 'userView']) ||
            'views/external-account/' + Espo.Utils.camelCaseToHyphen(authMethod);

        Espo.Ui.notifyWait();

        this.createView('content', viewName, {
            fullSelector: '#external-account-content',
            id: id,
            integration: integration
        }, view => {
            this.renderHeader();
            view.render();
            Espo.Ui.notify(false);

            $(window).scrollTop(0);

            this.controlCurrentLink(id);
        });
		logger.debug(`<<< Exiting openExternalAccount(id=${id})`);
    }

    controlCurrentLink() {
		logger.debug('>>> Entering controlCurrentLink()');
        const id = this.integration;

		logger.debug(`controlCurrentLink(): id → ${id}`);
        this.element.querySelectorAll('.external-account-link').forEach(element => {
            element.classList.remove('disabled', 'text-muted');
        });

        const currentLink = this.element.querySelector(`.external-account-link[data-id="${id}"]`);
		logger.debug(`controlCurrentLink(): currentLink → ${currentLink}`);

        if (currentLink) {
            currentLink.classList.add('disabled', 'text-muted');
			logger.debug('<<< Exiting controlCurrentLink()');
        }
    }

    renderDefaultPage() {
		logger.debug('>>> Entering renderDefaultPage()');
        $('#external-account-header').html('').hide();
        $('#external-account-content').html('');
		logger.debug('<<< Exiting renderDefaultPage()');
    }

    renderHeader() {
		logger.debug('>>> Entering renderHeader()');
        const $header = $('#external-account-header');

        if (!this.id) {
            $header.html('');

            return;
        }

        $header.show().text(this.integration);
		logger.debug('<<< Exiting renderHeader()');
    }

    updatePageTitle() {
		logger.debug('>>> Entering updatePageTitle()');
        this.setPageTitle(this.translate('ExternalAccount', 'scopeNamesPlural'));
		logger.debug('<<< Exiting updatePageTitle()');
    }
}

export default ExternalAccountIndex;
