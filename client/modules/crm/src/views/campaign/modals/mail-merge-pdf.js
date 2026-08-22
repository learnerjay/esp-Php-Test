const logger = console;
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

define('crm:views/campaign/modals/mail-merge-pdf', ['views/modal', 'ui/select'],
function (Dep, /** module:ui/select */ Select) {
logger.debug(`>>> Entering function(Dep=${Dep},module=${module})`);

    return Dep.extend({

        template: 'crm:campaign/modals/mail-merge-pdf',

        data: function () {
			logger.debug('>>> Entering data()');
            return {
                linkList: this.linkList,
            };
			logger.debug('<<< Exiting data()');
        },

        setup: function () {
			logger.debug('>>> Entering setup()');
            Dep.prototype.setup.call(this);

            this.headerText = this.translate('Generate Mail Merge PDF', 'labels', 'Campaign');

            var linkList = ['contacts', 'leads', 'accounts', 'users'];
			logger.debug(`setup(): linkList → ${linkList}`);
            this.linkList = [];

			logger.debug(`function(Dep=${Dep},module=${module}): this.linkList → ${this.linkList}`);
            linkList.forEach(link => {
                if (!this.model.get(link + 'TemplateId')) {
					logger.debug(`setup(): this.linkList → ${this.linkList}`);
                    return;
                }

                let targetEntityType = this.getMetadata()
                    .get(['entityDefs', 'TargetList', 'links', link, 'entity']);

                if (!this.getAcl().checkScope(targetEntityType)) {
                    return;
                }

                this.linkList.push(link);
            });
			logger.debug('<<< Exiting setup()');

            this.buttonList.push({
                name: 'proceed',
                label: 'Proceed',
                style: 'danger'
            });

            this.buttonList.push({
                name: 'cancel',
                label: 'Cancel'
            });
        },

        afterRender: function () {
			logger.debug('>>> Entering afterRender()');
            Select.init(this.$el.find('.field[data-name="link"] select'));
			logger.debug('<<< Exiting afterRender()');
        },

        actionProceed: function () {
			logger.debug('>>> Entering actionProceed()');
            let link = this.$el.find('.field[data-name="link"] select').val();
			logger.debug(`<<< Exiting function(Dep=${Dep},module=${module})`);

			logger.debug(`actionProceed(): link → ${link}`);
            this.trigger('proceed', link);
			logger.debug('<<< Exiting actionProceed()');
        },
    });
});
