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

export default class UpgradeIndexView extends View {

    template = 'admin/upgrade/index'

    packageContents = null

    data() {
		logger.debug('>>> Entering data()');
        return {
            versionMsg: this.translate('Current version') + ': ' + this.getConfig().get('version'),
            infoMsg: this.translate('upgradeInfo', 'messages', 'Admin')
                .replace('{url}', 'https://www.espocrm.com/documentation/administration/upgrading/'),
            backupsMsg: this.translate('upgradeBackup', 'messages', 'Admin'),
            upgradeRecommendation: this.translate('upgradeRecommendation', 'messages', 'Admin'),
            downloadMsg: this.translate('downloadUpgradePackage', 'messages', 'Admin')
                .replace('{url}', 'https://www.espocrm.com/download/upgrades'),
        };
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$el.find('.panel-body a').attr('target', '_BLANK');
		logger.debug('<<< Exiting afterRender()');
    }

    events = {
        /** @this UpgradeIndexView */
        'change input[name="package"]': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            this.$el.find('button[data-action="upload"]')
                .addClass('disabled')
                .attr('disabled', 'disabled');

            this.$el.find('.message-container').html('');

            const files = e.currentTarget.files;

            if (files.length) {
                this.selectFile(files[0]);
				logger.debug(`<<< Exiting function(e=${e})`);
            }
        },
        /** @this UpgradeIndexView */
        'click button[data-action="upload"]': function () {
            this.upload();
        },
    }

    selectFile(file) {
		logger.debug(`>>> Entering selectFile(file=${file})`);
        const fileReader = new FileReader();

		logger.debug(`selectFile(file=${file}): fileReader → ${fileReader}`);
        fileReader.onload = (e) => {
            this.packageContents = e.target.result;

			logger.debug(`selectFile(file=${file}): this.packageContents → ${this.packageContents}`);
            this.$el.find('button[data-action="upload"]')
                .removeClass('disabled')
                .removeAttr('disabled');
        };

        fileReader.readAsDataURL(file);
		logger.debug(`<<< Exiting selectFile(file=${file})`);
    }

    showError(msg) {
		logger.debug(`>>> Entering showError(msg=${msg})`);
        msg = this.translate(msg, 'errors', 'Admin');

		logger.debug(`showError(msg=${msg}): msg → ${msg}`);
        this.$el.find('.message-container').html(msg);
		logger.debug(`<<< Exiting showError(msg=${msg})`);
    }

    upload() {
		logger.debug('>>> Entering upload()');
        this.$el.find('button[data-action="upload"]')
            .addClass('disabled')
            .attr('disabled', 'disabled');

        Espo.Ui.notify(this.translate('Uploading...'));

        Espo.Ajax
            .postRequest('Admin/action/uploadUpgradePackage', this.packageContents, {
                contentType: 'application/zip',
                timeout: 0,
            })
            .then(data => {
                if (!data.id) {
                    this.showError(this.translate('Error occurred'));

                    return;
                }

                Espo.Ui.notify(false);

                this.createView('popup', 'views/admin/upgrade/ready', {
                    upgradeData: data,
                }, view => {
                    view.render();

                    this.$el.find('button[data-action="upload"]')
                        .removeClass('disabled')
                        .removeAttr('disabled');

                    view.once('run', () => {
                        view.close();

                        this.$el.find('.panel.upload').addClass('hidden');

                        this.run(data.id, data.version);
                    });
                });
            })
            .catch(xhr => {
                this.showError(xhr.getResponseHeader('X-Status-Reason'));
				logger.error('Exception in upload()');

                Espo.Ui.notify(false);
            });
			logger.debug('<<< Exiting upload()');
    }

    textNotification(text) {
		logger.debug(`>>> Entering textNotification(text=${text})`);
        this.$el.find('.notify-text').html(text);
		logger.debug(`<<< Exiting textNotification(text=${text})`);
    }

    run(id, version) {
		logger.debug(`>>> Entering run(id=${id},version=${version})`);
        const msg = this.translate('Upgrading...', 'labels', 'Admin');

        Espo.Ui.notify(this.translate('pleaseWait', 'messages'));

        this.textNotification(msg);

        Espo.Ajax
            .postRequest('Admin/action/runUpgrade', {id: id}, {timeout: 0, bypassAppReload: true})
            .then(() => {
                const cache = this.getCache();
				logger.debug(`run(id=${id},version=${version}): cache → ${cache}`);

                if (cache) {
                    cache.clear();
                }

                this.createView('popup', 'views/admin/upgrade/done', {
                    version: version,
                }, view => {
                    Espo.Ui.notify(false);

                    view.render();
                });
            })
            .catch(xhr => {
                this.$el.find('.panel.upload').removeClass('hidden');
				logger.error(`Exception in run(id=${id},version=${version}): (no error binding)`);

                const msg = xhr.getResponseHeader('X-Status-Reason');
				logger.debug(`run(id=${id},version=${version}): msg → ${msg}`);

                this.textNotification(this.translate('Error') + ': ' + msg);
            });
			logger.debug(`<<< Exiting run(id=${id},version=${version})`);
    }
}
