// Force la cible iOS minimale de tous les pods.
// Xcode 27 refuse les pods qui visent moins que iOS 15.
// À retirer après la montée de SDK Expo, US-53.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# withPodsDeploymentTarget';

module.exports = function withPodsDeploymentTarget(config, { target = '15.1' } = {}) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const podfile = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfile, 'utf8');
      if (contents.includes(MARKER)) return cfg;

      const snippet = [
        `    ${MARKER}`,
        '    installer.pods_project.targets.each do |t|',
        '      t.build_configurations.each do |c|',
        `        c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${target}'`,
        '      end',
        '    end',
      ].join('\n');

      contents = contents.replace(/post_install do \|installer\|\n/, (m) => `${m}${snippet}\n`);
      if (!contents.includes(MARKER)) {
        throw new Error('withPodsDeploymentTarget : bloc post_install introuvable dans le Podfile');
      }
      fs.writeFileSync(podfile, contents);
      return cfg;
    },
  ]);
};
