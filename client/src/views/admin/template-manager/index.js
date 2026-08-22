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

export default class TemplateManagerIndexView extends View {

    template = 'admin/template-manager/index'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            templateDataList: this.templateDataList,
        };
    }

    events = {
        /** @this TemplateManagerIndexView */
        'click [data-action="selectTemplate"]': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            const name = $(e.currentTarget).data('name');

			logger.debug(`function(e=${e}): name → ${name}`);
            this.getRouter().checkConfirmLeaveOut(() => {
                this.selectTemplate(name);
            });
			logger.debug(`<<< Exiting function(e=${e})`);
        }
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.templateDataList = [];

        const templateList = Object.keys(this.getMetadata().get(['app', 'templates']) || {});
		logger.debug(`setup(): templateList → ${templateList}`);
		logger.debug(`setup(): this.templateDataList → ${this.templateDataList}`);

        templateList.sort((v1, v2) => {
            return this.translate(v1, 'templates', 'Admin')
                .localeCompare(this.translate(v2, 'templates', 'Admin'));
        });

        templateList.forEach(template =>{
            const defs = /** @type {Record} */
                this.getMetadata().get(['app', 'templates', template]);

            if (defs.scopeListConfigParam || defs.scopeList) {
                const scopeList = Espo.Utils
                    .clone(defs.scopeList || this.getConfig().get(defs.scopeListConfigParam) || []);

                scopeList.sort((v1, v2) => {
                    return this.translate(v1, 'scopeNames')
                        .localeCompare(this.translate(v2, 'scopeNames'));
                });

                scopeList.forEach(scope => {
                    const o = {
                        name: `${template}_${scope}`,
                        text: this.translate(template, 'templates', 'Admin') + ' · ' +
                            this.translate(scope, 'scopeNames'),
                    };

                    this.templateDataList.push(o);
                });

                return;
            }

            const o = {
                name: template,
                text: this.translate(template, 'templates', 'Admin'),
            };

            this.templateDataList.push(o);
        });

        this.selectedTemplate = this.options.name;

		logger.debug(`setup(): this.selectedTemplate → ${this.selectedTemplate}`);
        if (this.selectedTemplate) {
            this.once('after:render', () => {
                this.selectTemplate(this.selectedTemplate, true);
            });
			logger.debug('<<< Exiting setup()');
        }
    }

    selectTemplate(name) {
		logger.debug(`>>> Entering selectTemplate(name=${name})`);
        this.selectedTemplate = name;

        this.getRouter().navigate('#Admin/templateManager/name=' + this.selectedTemplate, {trigger: false});
		logger.debug(`selectTemplate(name=${name}): this.selectedTemplate → ${this.selectedTemplate}`);

        this.createRecordView();

        this.$el.find('[data-action="selectTemplate"]')
            .removeClass('disabled')
            .removeAttr('disabled');

		logger.debug(`<<< Exiting selectTemplate(name=${name})`);
        this.$el.find(`[data-name="${name}"][data-action="selectTemplate"]`)
            .addClass('disabled')
            .attr('disabled', 'disabled');
    }

    createRecordView() {
		logger.debug('>>> Entering createRecordView()');
        Espo.Ui.notifyWait();

        this.createView('record', 'views/admin/template-manager/edit', {
            selector: '.template-record',
            name: this.selectedTemplate,
        }, (view) => {
            view.render();

            Espo.Ui.notify(false);
            $(window).scrollTop(0);
        });
		logger.debug('<<< Exiting createRecordView()');
    }

    updatePageTitle() {
		logger.debug('>>> Entering updatePageTitle()');
        this.setPageTitle(this.getLanguage().translate('Template Manager', 'labels', 'Admin'));
		logger.debug('<<< Exiting updatePageTitle()');
    }
}
